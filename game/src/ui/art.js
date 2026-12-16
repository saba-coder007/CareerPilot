const paths = {
  interview:'M3 4h18v13H9l-6 4V4ZM7 9h10M7 13h6',
  insights:'M3 3v18h18M7 16v-5m5 5V5m5 11V8',
  codeMark:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 3l-4 18',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16 7l-2.4 6.6L7 17l3.4-7Z',
  dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  cv:'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6M9 16h4',
  jobs:'M2 7h20v14H2ZM8 7V3h8v4M2 12l10 2 10-2M12 12v4',
  climb:'M2 20 10 4l4 7 2-3 6 12ZM7 10l3 2 3-2',
  save:'M5 3h14v18l-7-5-7 5Z',
  flame:'M12 2c2 6-5 6-3 11-2 0-3-2-3-3-6 12 13 17 14 4 0-3-2-6-3-7 0 3-1 4-2 4 1-4-1-8-3-9Z',
  trophy:'M6 3h12v5c0 10-12 10-12 0ZM6 5H2q0 7 6 7M18 5h4q0 7-6 7M12 16v5M7 21h10',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  silent:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m-6 0 6-6',
  tick:'M4 12l5 5L20 6',
  flag:'M5 22V3c5-4 10 4 15 0v10c-5 4-10-4-15 0',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  copy:'M8 8h13v13H8zM4 16H3V3h13v1',
  download:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
  calendar:'M3 5h18v16H3zM7 2v6m10-6v6M3 10h18',
  play:'M6 3l14 9-14 9z',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  book: 'M20 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2M18 17v4M9 7h6M9 11h4',
  settings: 'M3 7h3m6 0h9m-18 10h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  zap: 'M14 2 3.5 14h7.8L10 22l10.5-12h-7.8Z',
  heart: 'M12 21 3.6 13C-2.2 6.6 6 0 12 6.4 18 0 26.2 6.6 20.4 13Z',
  question: 'M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 2-2ZM9.6 8.4c0-3.1 5-3.1 5 0 0 2-2.6 1.8-2.6 3.4M12 14.6v.1',
  clock: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 6.5V12l3.6 2.4',
  close: 'M5 5l14 14M5 19 19 5'
}

function svgElement(tag, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg',tag)
  for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value)
  return node
}

export function icon(name) {
  const svg = svgElement('svg',{viewBox:'0 0 24 24',class:'icon icon-'+name,'aria-hidden':true})
  svg.append(svgElement('path',{d:paths[name]}))
  return svg
}
