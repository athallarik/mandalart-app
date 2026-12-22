import './characters.css'

/** One family of faces, the same eyes for everyone. Drawn around 0,0; the parent scales it. */
const line = { fill: 'none', stroke: 'var(--ink)', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' }
const MOUTHS = {
  senyum: <path d="M-5 8q5 4 10 0" {...line} />,
  penasaran: <ellipse cx="0" cy="9.5" rx="2.6" ry="3" />,
  datar: <path d="M-3.5 9.5h7" {...line} />,
  bingung: <path d="M-6 10q2-3 4 0t4 0t4-1" {...line} />,
  kaget: <ellipse cx="0" cy="11" rx="3.6" ry="4.6" />,
  senang: <path d="M-6.5 7q6.5 10 13 0Z" {...line} />,
}

/** light: white face on a dark body, with pupils that move inside the eyes. */
export function Face({ face, gap, scale, light = false, shut = false }) {
  const paint = light ? 'var(--surface)' : 'var(--ink)'
  return (
    <g data-p="face">
      <g transform={`scale(${scale})`} data-face={face} data-shut={shut || undefined} className={light ? 'cast-face cast-face-light' : 'cast-face'}>
        <g data-p="lids">
          <g className="cast-open">
            {[-gap, gap].map((x) => light ? (
              <g key={x}>
                <circle cx={x} cy="0" r="5.6" fill={paint} />
                <g data-p="pupil"><circle cx={x} cy="0" r="3" fill="var(--ink)" /></g>
              </g>
            ) : (
              <g key={x}>
                <circle cx={x} cy="0" r="3.8" fill={paint} />
                <circle cx={x + 1.3} cy="-1.3" r="1.2" fill="var(--surface)" />
              </g>
            ))}
          </g>
          <path className="cast-shut" d={`M${-gap - 4} -1q4 4 8 0M${gap - 4} -1q4 4 8 0`} {...line} stroke={paint} />
        </g>
        {Object.entries(MOUTHS).map(([name, mouth]) => (
          <g key={name} className="cast-mouth" data-mouth={name} fill={paint} style={light ? { '--ink': 'var(--surface)' } : undefined}>{mouth}</g>
        ))}
      </g>
    </g>
  )
}
