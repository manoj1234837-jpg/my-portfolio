import { useMemo, useState } from 'react';
import { Network } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

interface GraphNode {
  id: string;
  label: string;
  column: 0 | 1 | 2;
  color: string;
}

export function ConnectionMapSection() {
  const { data } = usePortfolio();
  const enabled = data?.appearance?.enableConnectionMap ?? true;
  const [activeId, setActiveId] = useState<string | null>(null);

  const { nodes, edges } = useMemo(() => {
    const coreDomains: GraphNode[] = [
      { id: 'dom-ai', label: 'AI & Machine Learning', column: 0, color: '#00E5FF' },
      { id: 'dom-web', label: 'Web Engineering', column: 0, color: '#8B5CF6' },
      { id: 'dom-sys', label: 'Software Systems', column: 0, color: '#2563EB' },
      { id: 'dom-db', label: 'Database Design', column: 0, color: '#22C55E' },
    ];

    const keyTechs: GraphNode[] = [
      { id: 'tech-python', label: 'Python', column: 1, color: '#00E5FF' },
      { id: 'tech-java', label: 'Java & C/C++', column: 1, color: '#2563EB' },
      { id: 'tech-web', label: 'HTML / CSS / JS', column: 1, color: '#8B5CF6' },
      { id: 'tech-ml', label: 'ML / NLP / TF-IDF', column: 1, color: '#00E5FF' },
      { id: 'tech-sql', label: 'MySQL / SQL', column: 1, color: '#22C55E' },
    ];

    const projectNodes: GraphNode[] = (data?.projects || []).slice(0, 6).map((p) => ({
      id: `proj-${p.slug}`,
      label: p.title.replace(' – Python Learning Platform', ''),
      column: 2,
      color: '#F1F5F9',
    }));

    const linkPairs: Array<[string, string]> = [
      ['dom-ai', 'tech-python'],
      ['dom-ai', 'tech-ml'],
      ['dom-web', 'tech-web'],
      ['dom-web', 'tech-python'],
      ['dom-sys', 'tech-java'],
      ['dom-sys', 'tech-python'],
      ['dom-db', 'tech-sql'],
    ];

    for (const p of data?.projects || []) {
      const pid = `proj-${p.slug}`;
      const text = `${p.category} ${p.technologies.join(' ')}`.toLowerCase();
      if (text.includes('python')) linkPairs.push(['tech-python', pid]);
      if (text.includes('java') || text.includes('c++') || text.includes('seb')) {
        linkPairs.push(['tech-java', pid]);
      }
      if (text.includes('html') || text.includes('css') || text.includes('javascript')) {
        linkPairs.push(['tech-web', pid]);
      }
      if (
        text.includes('machine learning') ||
        text.includes('nlp') ||
        text.includes('tf-idf') ||
        text.includes('classification')
      ) {
        linkPairs.push(['tech-ml', pid]);
      }
      if (text.includes('database') || text.includes('sql') || text.includes('backend')) {
        linkPairs.push(['tech-sql', pid]);
      }
    }

    return {
      nodes: [...coreDomains, ...keyTechs, ...projectNodes],
      edges: linkPairs,
    };
  }, [data?.projects]);

  if (!enabled || nodes.length === 0) return null;

  const colNodes = (col: 0 | 1 | 2) => nodes.filter((n) => n.column === col);

  const getCoords = (node: GraphNode) => {
    const group = colNodes(node.column);
    const idx = group.findIndex((n) => n.id === node.id);
    const x = node.column === 0 ? 130 : node.column === 1 ? 450 : 770;
    const spacing = 320 / (group.length + 1);
    const y = (idx + 1) * spacing + 20;
    return { x, y };
  };

  const connectedToActive = new Set<string>();
  if (activeId) {
    connectedToActive.add(activeId);
    for (const [a, b] of edges) {
      if (a === activeId) connectedToActive.add(b);
      if (b === activeId) connectedToActive.add(a);
    }
  }

  return (
    <section className="relative py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-[#00E5FF]">
                <Network className="h-4 w-4" />
                <span>DIGITAL CONNECTION MAP</span>
              </div>
              <h3 className="mt-1 font-display text-xl font-semibold text-white">
                Domains ↔ Technologies ↔ Projects Architecture
              </h3>
            </div>
            <span className="font-mono text-xs text-slate-400">
              Hover or tap any node to trace connections
            </span>
          </div>

          {/* Interactive SVG Graph */}
          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 900 360"
              className="w-full min-w-[680px]"
              role="img"
              aria-label="Digital connection map linking domains, skills, and projects"
            >
              {/* Column Labels */}
              <text x="130" y="20" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono">
                DOMAINS
              </text>
              <text x="450" y="20" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono">
                CORE STACK
              </text>
              <text x="770" y="20" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono">
                PROJECTS
              </text>

              {/* Edges */}
              {edges.map(([fromId, toId], i) => {
                const fromNode = nodes.find((n) => n.id === fromId);
                const toNode = nodes.find((n) => n.id === toId);
                if (!fromNode || !toNode) return null;
                const p1 = getCoords(fromNode);
                const p2 = getCoords(toNode);
                const isLit = !activeId || (connectedToActive.has(fromId) && connectedToActive.has(toId));
                const cx1 = p1.x + (p2.x - p1.x) * 0.5;
                return (
                  <path
                    key={`${fromId}-${toId}-${i}`}
                    d={`M ${p1.x} ${p1.y} C ${cx1} ${p1.y}, ${cx1} ${p2.y}, ${p2.x} ${p2.y}`}
                    fill="none"
                    stroke={isLit && activeId ? '#00E5FF' : '#334155'}
                    strokeWidth={isLit && activeId ? 2 : 1.1}
                    strokeOpacity={isLit ? 0.85 : 0.2}
                  />
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const { x, y } = getCoords(node);
                const isLit = !activeId || connectedToActive.has(node.id);
                return (
                  <g
                    key={node.id}
                    onMouseEnter={() => setActiveId(node.id)}
                    onMouseLeave={() => setActiveId(null)}
                    onClick={() => setActiveId((prev) => (prev === node.id ? null : node.id))}
                    className="cursor-pointer"
                    opacity={isLit ? 1 : 0.28}
                  >
                    <rect
                      x={x - 95}
                      y={y - 18}
                      width="190"
                      height="36"
                      rx="10"
                      fill="#050816"
                      stroke={activeId === node.id ? '#00E5FF' : node.color}
                      strokeWidth={activeId === node.id ? 2 : 1.2}
                      strokeOpacity="0.75"
                    />
                    <text
                      x={x}
                      y={y + 4}
                      textAnchor="middle"
                      fill="#F1F5F9"
                      fontSize="11.5"
                      fontFamily="Inter, sans-serif"
                      fontWeight="500"
                    >
                      {node.label.length > 23 ? `${node.label.slice(0, 21)}…` : node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
