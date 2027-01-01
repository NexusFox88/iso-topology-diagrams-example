# frozen_string_literal: true

# Each row represents an independent change. The union in the native JSON
# describes changing all files together and would hide the smaller cases.
class Impact
  INK = '#212133'
  RED = '#962744'
  PAPER = '#FCF9F4'
  GREEN = '#086452'

  def initialize(result)
    files = result.fetch('files')
    raise 'Choose 1–6 files' unless files.is_a?(Array) && files.size.between?(1, 6)

    @count = result.fetch('total').fetch('all_examples_count')
    raise 'Invalid suite size' unless @count.is_a?(Integer) && @count.positive?

    @rows = files.map { |item| row(item) }
    raise 'Duplicate change' if @rows.map(&:first).uniq.size != files.size
  end

  def project
    parts = []
    links = []
    y = 0
    @rows.each_with_index do |(name, reason, labels, broad), i|
      a, b = %W[change#{i} trigger#{i}]
      height = 100 * labels.size
      tone = broad ? RED : GREEN
      parts << block(a, name, 0, y, 334, INK, PAPER, height)
      parts << block(b, reason, 438, y, 300, broad ? '#FFE4E7' : '#C9F1DF', tone, height)
      stroke = { color: tone, width: 3 }
      stroke[:dash] = '12 7' if broad
      links << wire("#{a}.port-right", "#{b}.port-left", stroke)
      labels.each_with_index do |line, j|
        dest = "tests#{i}_#{j}"
        pct = (100.0 * (j + 0.5) / labels.size).round
        parts << block(dest, line, 842, y + height * pct / 100.0 - 41, 432, '#EEEAF7', INK, 82)
        links << wire("#{b}.port-right-#{pct}", "#{dest}.port-left", stroke)
      end
      y += height + 44
    end
    scene = { canvas: { projection: 'top', padding: 32, background: PAPER, aspectRatio: -1 },
              nodes: { scene: { shape: 'composite', parts: parts, connectors: links } } }
    { version: 1, format: 'yaml', source: JSON.pretty_generate(scene), layout_state: { version: 1 } }
  end

  private

  def path(value)
    raise 'Expected a short relative project path' unless value.is_a?(String) &&
      value.match?(%r{\A[A-Za-z0-9_./-]{1,26}\z}) && !value.start_with?('/') &&
      value.split('/', -1).none? { |part| %w[. ..].include?(part) || part.empty? }

    value
  end

  def row(file)
    name = path(file.fetch('path'))
    raise 'Inconsistent project path' unless file.fetch('file_name') == "/#{name}"

    status = file.fetch('status')
    reason = { 'tracked' => 'Recorded use', 'boot_file' => 'Boot file',
               'whole_suite_invalidator' => 'Suite rule' }.fetch(status) { raise 'No tracked impact available' }
    broad = status != 'tracked'
    examples = file.fetch('examples')
    n = file.fetch('example_count')
    raise 'Incomplete examples' unless examples.is_a?(Array) && n.is_a?(Integer) &&
      n.between?(1, @count) && examples.length == n && (!broad || n == @count)

    ids = {}
    locations = Hash.new { |h, k| h[k] = [] }
    examples.each do |entry|
      id = entry.fetch('example_id')
      raise 'Invalid or repeated example' unless id.is_a?(String) && !id.empty? && !ids.key?(id)
      ids[id] = true
      match = %r{\A/([^:]+):([1-9][0-9]*)\z}.match(entry.fetch('location'))
      raise 'Missing example location' unless match
      locations[path(match[1])] << Integer(match[2])
    end
    raise 'Wrong spec count' unless locations.size == file.fetch('spec_file_count')
    labels = if broad
              ["Entire suite\n#{locations.size} spec #{locations.size == 1 ? 'file' : 'files'}"]
            else
              lines = locations.sort.map { |spec, nums| "#{spec}   L#{nums.sort.join(', ')}" }
              raise 'Use the full HTML report for dense results' if lines.size > 3 || lines.any? { |s| s.size > 34 }
              lines
            end
    [name, "#{reason}\n#{n} of #{@count} examples", labels, broad]
  end

  def wire(src, dst, stroke)
    { from: src, to: dst, routing: 'orthogonal2', arrow: 'triangle', stroke: stroke }
  end

  def block(id, label, x, y, width, color, ink, height)
    { id: id, shape: 'rectangle', label: label, offset: { wx: x, wy: y, wz: 0 },
      geom: { w: width, d: height, h: 16 },
      style: { palette: { top: color, left: color, right: color }, stroke: { color: color, width: 1 },
               text: { family: 'Source Sans Pro', size: 25, weight: '600', color: ink } } }
  end
end
