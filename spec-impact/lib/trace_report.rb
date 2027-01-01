# frozen_string_literal: true

require 'digest'
require 'json'
require 'optparse'
require 'rspec_tracer'
abort 'Use the supplied Gemfile for rspec-tracer 2.0.0.rc.1.' unless Gem.loaded_specs.fetch('rspec-tracer').version.to_s == '2.0.0.rc.1'

require 'rspec_tracer/cli/blast_radius'
require 'rspec_tracer/cli/snapshot_helpers'

# Standalone reader for a completed run. Never load it in an RSpec hook.
class TraceReport
  SnapshotHelpers = RSpecTracer::CLI::SnapshotHelpers
  BlastRadius = RSpecTracer::CLI::BlastRadius
  Tracker = RSpecTracer::Tracker

  USAGE = 'rspec-tracer-graph <spec_path> [--html FILE]'

  # @param args [Array<String>] arguments after graph
  # @param stdout [IO] report destination
  # @param stderr [IO] diagnostics
  # @return [Integer] process status
  def self.run(args, stdout: $stdout, stderr: $stderr)
    if SnapshotHelpers.help_requested?(args)
      stdout.puts "Usage: #{USAGE}", 'List recorded files by example. Use blast-radius for the reverse direction.'
      return 0
    end

    spec, output = parse(args)

    loaded = SnapshotHelpers.load_snapshot(RSpecTracer.cache_path, command: 'graph', stderr: stderr)
    return 1 unless loaded

    report = new(loaded.first, spec)
    stdout.puts report.ascii
    report.save(output) if output
    0
  rescue Errno::EPIPE
    0
  rescue StandardError => e
    stderr.puts "graph: #{e.message}"
    1
  end

  def self.parse(args)
    output = nil
    rest = OptionParser.new do |options|
      options.on('--html FILE') do |name|
        raise ArgumentError, 'choose one new .html file' if output || File.extname(name) != '.html'

        output = name
      end
    end.parse(args)
    raise ArgumentError, "usage: #{USAGE}" unless rest.one? && !rest.first.start_with?('-')

    [rest.first, output]
  end

  def initialize(snapshot, path)
    @snapshot = snapshot
    @spec = BlastRadius.normalize_file_name(path)
    @files = {}
    @omitted = 0
    @triggers = suite_triggers
    @examples = examples
  end

  def ascii
    lines = ["#{@spec.delete_prefix('/')} (#{@examples.size} examples, may include transitive dependencies)"]
    shown = {}
    @examples.each_with_index do |entry, index|
      lines << "+- example #{index + 1} at line #{entry[:line]}"
      if entry[:files].size > 3 && shown.key?(entry[:files])
        lines << "|  -> same #{entry[:files].size} files as example #{shown[entry[:files]]}"
        next
      end
      shown[entry[:files]] = index + 1
      lines.concat(file_lines(entry[:files]))
    end
    lines << 'Suite-wide triggers' unless @triggers.empty?
    @triggers.sort.each { |file, reason| lines << "   #{file} (#{reason})" }
    lines << "#{@omitted} unresolved or external dependencies omitted" if @omitted.positive?
    lines.join("\n")
  end

  def save(path)
    data = { spec: @spec.delete_prefix('/'), examples: @examples, files: @files.sort.to_h,
             triggers: @triggers.sort.to_h, omitted: @omitted }
    template = File.read(File.join(__dir__, 'graph.html'))
    body = template.sub('TRACE_DATA') { JSON.generate(data).gsub('<') { '\u003c' } }
    File.open(path, File::WRONLY | File::CREAT | File::EXCL, 0o600) { |file| file.write(body) }
  end

  private

  def file_lines(files)
    return ['|  (no recorded project files)'] if files.empty?

    files.map do |file|
      info = @files.fetch(file)
      suffix = info[:stale] ? ' [changed or missing]' : ''
      "|  -> #{file} (#{info[:count]} in suite)#{suffix}"
    end
  end

  def local?(path)
    !path.empty? && !path.start_with?('/', '\\') &&
      !path.split(%r{[/\\]}).intersect?(%w[. ..]) && !path.match?(/[:\x00-\x1F\x7F]/)
  end

  def suite_triggers
    result = {}
    (@snapshot.boot_set || {}).each_key { |file| result[file] = 'boot' if local?(file) }
    Tracker::WholeSuiteInvalidators::WATCH_FILES.each do |file|
      result[file] = 'suite rule' if (@snapshot.wsi_snapshot || {}).key?(file)
    end
    result
  end

  def selected_examples
    selected = {}
    @snapshot.all_examples.each do |id, meta|
      file, line = SnapshotHelpers.example_location(meta)
      selected[id] = line.to_i if file == @spec
    end
    raise ArgumentError, 'No examples recorded for this spec. Run it first.' if selected.empty?
    raise ArgumentError, 'Expected a project spec path.' unless local?(@spec.delete_prefix('/'))

    selected
  end

  def examples
    selected = selected_examples
    verify_forward_index(selected)
    selected.sort_by { |id, line| [line, id] }.map do |id, line|
      files = (@snapshot.dependency[id] || []).sort.filter_map { |name| project_file(name, id) }
      { line: line, files: files }
    end
  end

  def verify_forward_index(selected)
    @snapshot.reverse_dependency.each do |name, ids|
      ids.each do |id|
        next unless selected.key?(id)
        next if (@snapshot.dependency[id] || []).include?(name)

        raise 'Stale cache. A forward dependency is missing. Run specs again.'
      end
    end
  end

  def project_file(name, id)
    relative = name.delete_prefix('/')
    meta = @snapshot.all_files[name]
    path = File.expand_path(relative, RSpecTracer.root)
    unless local?(relative) && SnapshotHelpers.fetch_meta(meta || {}, 'file_path') == path
      @omitted += 1
      return
    end

    @triggers[relative] = 'suite rule' if Tracker::WholeSuiteInvalidators::WATCH_FILES.include?(relative)
    return if @triggers.key?(relative)

    reverse = @snapshot.reverse_dependency.fetch(name, [])
    raise 'Stale cache. The reverse dependency is missing. Run specs again.' unless reverse.include?(id)

    @files[relative] ||= { count: reverse.size, stale: stale?(meta, path) }
    relative
  end

  def stale?(meta, path)
    return true unless File.file?(path) && !File.symlink?(path)
    return true unless File.realpath(path).start_with?("#{File.realpath(RSpecTracer.root)}/")

    digest = SnapshotHelpers.fetch_meta(meta, 'digest')
    actual = digest.to_s.size == 32 ? Digest::MD5.file(path) : Digest::SHA256.file(path)
    actual.hexdigest != digest
  rescue SystemCallError
    true
  end
end
