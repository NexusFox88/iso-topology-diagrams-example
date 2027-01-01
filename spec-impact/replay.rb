# frozen_string_literal: true

require 'digest'
require 'fileutils'
require 'json'
require 'open3'
require 'tmpdir'
require_relative 'lib/impact'

def run(*args)
  out, err, status = Open3.capture3(*args)
  raise "#{args.first}: #{err}\n#{out}" unless status.success?
  out
end

def hash_tree(dir)
  Dir.glob("#{dir}/**/*", File::FNM_DOTMATCH).select { |path| File.file?(path) }
     .to_h { |path| [path, Digest::SHA256.file(path).hexdigest] }
end

def rerun
  run(RbConfig.ruby, Gem.bin_path('rspec-core', 'rspec'), 'spec', '--order', 'defined')
  all = JSON.parse(File.read('rspec_tracer_report/report.json')).fetch('reports').fetch('all_examples')
  raise 'Unexpected suite' unless all.length == 4 && all.all? { |e| %w[skipped passed].include?(e['status']) }
  all.reject { |e| e['status'] == 'skipped' }
end

def forward
  reader = File.join(__dir__, 'bin/rspec-tracer-graph')
  run(RbConfig.ruby, reader, 'spec/refund_spec.rb', '--html', 'refund.html')
  page = File.read('refund.html')
  data = JSON.parse(page.split('type="application/json">').last.split('</script>').first)
  raise 'Suite rule missing' unless data.dig('triggers', '.rspec-tracer') == 'suite rule'
  raise 'Unexpected recording' unless data['examples'].map { |e| e['line'] } == [4, 9]
  raise 'Expected both examples to record rate.rb' unless data['examples'].all? { |e| e['files'].include?('lib/rate.rb') }
  raise 'Expected only example two to record delivery.rb' unless data['examples'].map { |e| e['files'].include?('lib/delivery.rb') } == [false, true]
  raise 'Leaked private data' if page.include?(Dir.pwd) || page.include?('does not credit')
  page
end

def render(json)
  reader = File.join(__dir__, 'bin/impact-map')
  project, error, ok = Open3.capture3(RbConfig.ruby, reader, stdin_data: JSON.generate(json))
  raise error unless ok.success? && error.empty?
  raise 'Unexpected project' unless project == JSON.pretty_generate(Impact.new(json).project) + "\n"
  File.write('impact.isotopo.json', project)
  _out, err, status = Open3.capture3('isotopo', 'render', '--no-repair', 'impact.isotopo.json', 'export')
  raise err unless status.success? && err.strip == "rendered 10 node(s) into export"
  svg = File.read('export/topology.svg')
  expect = %w[change0:trigger0 trigger0:tests0_0 change1:trigger1 trigger1:tests1_0
              trigger1:tests1_1 change2:trigger2 trigger2:tests2_0]
  # Match the arrow's endpoints against the actual painted rectangles.
  boxes = svg.scan(/data-part-id="([^"]+)"><rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/)
  raise 'Missing painted nodes' unless boxes.size == 10
  paths = svg.scan(/<path d="([^"]+)"[^>]*marker-end=/).flatten.map do |route|
    points = route.scan(/[ML]([\d.]+) ([\d.]+)/).map { |pair| pair.map(&:to_f) }
    raise 'Unexpected bend' unless points.size >= 2 && points.map(&:last).uniq.size == 1
    x0, y = points.first
    x1 = points.last.first
    hits = boxes.select { |_, _, top, _, h| y > top.to_f && y < top.to_f + h.to_f }
    a = hits.find { |_, x, _, w, _| x.to_f + w.to_f == x0 }
    b = hits.find { |_, x, *| x.to_f == x1 }
    raise 'Detached arrow' unless a && b && x0 < x1
    "#{a.first}:#{b.first}"
  end
  raise 'Rendered routes changed' unless paths.sort == expect.sort
  raise 'Private content in output' if [project, svg].any? { |s| s.include?(Dir.pwd) || s.include?('does not credit') }
  [project, svg]
end

def reject_invalid(input)
  [
    ->(f) { f[0]['path'] = '../billing' },
    ->(f) { f[0]['examples'][0]['location'] = '<unknown>' },
    ->(f) { f[0]['examples'][0]['location'] = '/spec/../outside.rb:4' },
    ->(f) { f[0]['status'] = 'untracked' },
    ->(f) { f[0]['example_count'] = 42 },
    ->(f) { f[1]['examples'][0] = f[1]['examples'][1] },
    ->(f) { f[0]['status'] = 'boot_file' }
  ].each do |corrupt|
    copy = JSON.parse(JSON.generate(input))
    corrupt.call(copy['files'])
    begin
      Impact.new(copy).project
    rescue RuntimeError
      next
    end
    raise 'Invalid input produced a map'
  end
end

changes = %w[lib/delivery.rb lib/rate.rb .rspec-tracer]
outdir = File.expand_path(ARGV.fetch(0, 'reports'))
abort 'Choose a new output directory' if File.exist?(outdir)
results = []
%w[json sqlite].each do |store|
  ENV['TRACE_STORE'] = store
  changes.each_with_index do |file, i|
    Dir.mktmpdir do |tmp|
      FileUtils.cp_r(File.join(__dir__, 'demo', '.'), tmp)
      Dir.chdir(tmp) do
        raise 'Missing baseline' unless rerun.size == 4
        cache = hash_tree('rspec_tracer_cache')
        suffix = store == 'json' ? 'dependency.json' : '.sqlite3'
        raise 'Wrong storage backend' unless cache.keys.any? { |p| p.end_with?(suffix) }

        json = JSON.parse(run(RbConfig.ruby, Gem.bin_path('rspec-tracer', 'rspec-tracer'),
                              'blast-radius', '--json', *changes))
        reject_invalid(json) if results.empty?
        report = forward
        project, svg = render(json)
        raise 'Cache mutated' unless hash_tree('rspec_tracer_cache') == cache
        raise 'Expected a warm cache' unless rerun.empty?

        File.open(file, 'a') { |f| f.puts "\n# One isolated change" }
        actual = rerun
        target = json.fetch('files').fetch(i)
        raise 'Wrong file' unless target['path'] == file
        expected = target.fetch('examples').map { |e| [e.fetch('example_id'), e.fetch('location')] }
        seen = actual.map { |e| [e.fetch('id'), '/' + e.fetch('location')] }
        raise "Unexpected impact #{file}: #{seen}" unless seen.sort == expected.sort && seen.size == [1, 4, 4][i]
        why = i == 2 ? 'Whole-suite invalidator changed' : 'Files changed'
        raise 'Wrong trigger' unless actual.map { |e| e.fetch('run_reason') }.uniq == [why]
        puts "#{store}  #{file}  #{seen.size}/4  #{why}"
        results << [report, project, svg]
      end
    end
  end
end
abort 'Reports diverged' unless results.uniq.size == 1
Dir.mkdir(outdir, 0o700)
%w[refund.html impact.isotopo.json impact.svg].zip(results.first).each do |name, bytes|
  File.write(File.join(outdir, name), bytes)
  puts "#{Digest::SHA256.hexdigest(bytes)}  #{name}"
end
