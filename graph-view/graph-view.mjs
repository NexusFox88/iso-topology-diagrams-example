// Render as an image. Never insert a diagram into the host DOM.
export class GraphView extends HTMLElement {
  #data
  #view = 'top'
  #root = this.attachShadow({mode:'open'})
  #select
  #image
  #toggle
  #download
  constructor() {
    super()
    this.#root.innerHTML = `
      <style>
        :host([hidden]) {display:none}
        :host {display:block;font:500 15px/1.5 system-ui;color:inherit}
        header {display:flex;align-items:center;gap:.65rem;flex-wrap:wrap;border-block:1px solid #8886;padding:.65rem 0}
        button,select {font:inherit;color:inherit;background:transparent;min-height:42px;cursor:pointer;padding:0 .75rem;border:1px solid #8889}
        select {max-width:100%}
        button:hover,select:hover {border-color:currentColor}
        button {margin-left:auto}
        img {width:100%;object-fit:contain;max-height:66vh;display:block;margin:1rem auto}
        a {color:inherit;text-underline-offset:.25rem}
        @media(max-width:520px) {select {width:100%} button {margin:0 auto 0 0}}
      </style>
      <header><select aria-label="Focus a node"></select><button type="button"></button>
      <a download="diagram.isotopo.json">Save project ↓</a></header><img>`
    this.#select = this.#root.querySelector('select')
    this.#image = this.#root.querySelector('img')
    this.#toggle = this.#root.querySelector('button')
    this.#download = this.#root.querySelector('a')
    this.#toggle.onclick = () => { this.view = this.view === 'top' ? 'iso' : 'top' }
    this.#select.onchange = () => {
      this.#paint()
      this.dispatchEvent(new CustomEvent('node-change', {detail:{id:this.selectedId}, bubbles:true, composed:true}))
    }
  }
  set bundle(data) {
    const previous = this.selectedId
    this.#data = data
    this.#select.replaceChildren(new Option('All nodes', ''), ...data.nodes.map(n => new Option(n.label, n.id)))
    this.#download.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data.project, null, 2))
    this.selectedId = data.nodes.some(n => n.id === previous) ? previous : ''
  }
  get selectedId() { return this.#select.value }
  set selectedId(id) {
    if (id && !this.#data?.nodes.some(n => n.id === id)) throw new RangeError('Unknown node')
    this.#select.value = id || ''
    this.#paint()
  }
  get view() { return this.#view }
  set view(name) {
    if (!['top','iso'].includes(name)) throw new RangeError('Unknown view')
    this.#view = name
    this.#paint()
  }
  #paint() {
    if (!this.#data) return
    const id = this.selectedId
    let svg = this.#data[this.view]
    if (id) {
      const xml = new DOMParser().parseFromString(svg, 'image/svg+xml')
      for (const el of xml.querySelectorAll('[data-part-id],[data-from][data-to]')) {
        if (![el.dataset.partId, el.dataset.from, el.dataset.to].includes(id)) el.setAttribute('opacity','0.58')
      }
      svg = new XMLSerializer().serializeToString(xml)
    }
    this.#image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    this.#image.alt = (this.view === 'top' ? 'Plan' : 'Isometric view') + ' · ' + this.#select.selectedOptions[0].text
    this.#toggle.textContent = this.view === 'top' ? 'View in 2.5D' : 'Show plan'
  }
}
customElements.define('architecture-view', GraphView)
