# frozen_string_literal: true

require 'open3'
require 'fileutils'
require 'digest'
require 'json'
require 'tmpdir'

def run(*args, fail: false)
  out, err, status = Open3.capture3(*args)
  raise "#{args.first}: #{err}\n#{out}" unless status.success? == !fail
  fail ? err : out
end

def hashes
  Dir.glob('rspec_tracer_cache/**/*', File::FNM_DOTMATCH)
    .select { |f| File.file?(f) }.to_h { |f| [f, Digest::SHA256.file(f).hexdigest] }
end

spec = 'spec/invoice_spec.rb'
cmd = [RbConfig.ruby, File.join(__dir__, 'bin/rspec-tracer-graph'), spec]
results = []
%w[json sqlite].each do |store|
  ENV['TRACE_STORE'] = store
  Dir.mktmpdir do |dir|
    FileUtils.cp_r(File.join(__dir__, 'demo', '.'), dir)
    Dir.chdir(dir) do
      run(*cmd, fail: true)
      run(RbConfig.ruby, Gem.bin_path('rspec-core', 'rspec'), spec)
      before = hashes
      raise 'missing cache' if before.empty?
      raise 'wrong backend' unless before.keys.any? { |path| path.end_with?(store == 'json' ? 'dependency.json' : '.sqlite3') }
      radius = [RbConfig.ruby, Gem.bin_path('rspec-tracer', 'rspec-tracer'), 'blast-radius', '--json', 'lib/rate.rb', '.rspec-tracer']
      files = JSON.parse(run(*radius)).fetch('files')
      raise unless files.map { |f| f['status'] } == %w[tracked whole_suite_invalidator]
      raise unless files.all? { |f| f['example_count'] == 2 }
      3.times do |i|
        path = "view-#{i}.html"
        text = run(*cmd, '--html', path)
        raise unless text.scan('-> lib/rate.rb').size == 2 && text.include?('.rspec-tracer (suite rule)')
        report = File.read(path)
        results << report
        raise if report.include?(dir) || report.include?(Dir.pwd)
        data = JSON.parse(report.split('type="application/json">').last.split('</script>').first)
        raise unless data['examples'].map { |e| "/#{spec}:#{e['line']}" }.sort == files.first['examples'].map { |e| e['location'] }.sort
        raise unless data['examples'].all? { |e| e['files'] == ['lib/rate.rb'] }
        raise unless data.dig('files', 'lib/rate.rb', 'count') == 2
        raise unless data['triggers'] == { '.rspec-tracer' => 'suite rule' }
      end
      run(*cmd, '--html', 'view-0.html', fail: true)
      raise unless File.read('view-0.html') == results.first
      run(*cmd, '--html', 'bad.txt', fail: true)
      run(*cmd.take(2), 'missing_spec.rb', fail: true)
      File.write('lib/rate.rb', '# updated')
      raise unless run(*cmd).include?('changed or missing')
      raise unless hashes == before
      if store == 'json'
        rev = Dir.glob('rspec_tracer_cache/*/reverse_dependency.json').first
        forward = File.join(File.dirname(rev), 'dependency.json')
        saved = File.read(forward)
        File.write(forward, '{}')
        raise unless run(*cmd, fail: true).include?('forward dependency')
        File.write(forward, saved)
        File.write(rev, '{}')
        raise unless run(*cmd, fail: true).include?('reverse dependency')
        File.write(forward, '{}')
        raise unless run(*cmd).include?('no recorded project files')
      end
      puts "#{store} ok"
    end
  end
end
raise 'reports differ' unless results.uniq.size == 1
puts "#{results.size} identical reports, sha256 #{Digest::SHA256.hexdigest(results.first)}"
