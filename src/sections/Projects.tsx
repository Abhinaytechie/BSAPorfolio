import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ArrowUpRight, Github, X } from 'lucide-react';

interface ArchitectureNode {
  title: string;
  subtitle?: string;
  connectTo?: number[];
}

interface Project {
  number: string;
  title: string;
  signature: string;
  category: string;
  description: string;
  hardPart: string;
  impact: string;
  tags: string[];
  links: {
    github: string;
    live?: string;
  };
  color: string;
  ink: string;
  panel: string;
  architecture: ArchitectureNode[][];
}

interface ProjectCardStyle extends CSSProperties {
  '--project-color': string;
  '--project-ink': string;
  '--project-panel': string;
  '--stack-index': number;
}

interface ProjectDialogStyle extends CSSProperties {
  '--project-ink': string;
  '--project-panel': string;
}

const projects: Project[] = [
  {
    number: '01',
    title: 'CodeAtlas',
    signature: 'map(repo) → onboarding',
    category: 'AI Engineering',
    description:
      'Turns repository structure into a visual map and a focused path for new engineers, with roadmaps, mock interviews, and README generation.',
    hardPart:
      'Turning a large repository into a path a new engineer can follow — AST structure, a visual map, and guidance that does not dump the whole codebase at once.',
    impact: '~40% faster onboarding',
    tags: ['React', 'AI Agents', 'AST Parsing', 'Vector DB'],
    links: {
      github: 'https://github.com/Abhinaytechie/CodeAtlas',
      live: 'https://yourcodeatlas.vercel.app/',
    },
    color: '#684be8',
    ink: '#fff',
    panel: '#e7e1ff',
    architecture: [
      [{ title: 'Git repository', connectTo: [0] }],
      [{ title: 'AST parser', subtitle: 'symbols + imports', connectTo: [0, 1] }],
      [
        { title: 'Code graph', subtitle: 'structure', connectTo: [0, 1] },
        { title: 'Vector index', subtitle: 'search context', connectTo: [1] },
      ],
      [
        { title: 'Visual map' },
        { title: 'AI guidance', subtitle: 'onboarding' },
      ],
    ],
  },
  {
    number: '02',
    title: 'LinkedIn Automation System',
    signature: 'publish(trend) → post',
    category: 'Automation',
    description:
      'Automates trend research, post drafting, and publishing in a single workflow, keeping each post tied to a timely signal.',
    hardPart:
      'Keeping research, drafting, and publishing in one loop so the post stays specific to the day’s signal instead of reading like a generic model dump.',
    impact: '10× outreach efficiency',
    tags: ['Python', 'LangChain', 'n8n', 'Groq API', 'LinkedIn Webhooks'],
    links: {
      github: 'https://github.com/Abhinaytechie/linkedinautomation',
    },
    color: '#59bac2',
    ink: '#092e31',
    panel: '#def4f1',
    architecture: [
      [{ title: 'Trend signal' }],
      [{ title: 'Research', subtitle: 'sources + context' }],
      [{ title: 'Drafting agent', subtitle: 'LangChain + Groq' }],
      [{ title: 'n8n workflow', subtitle: 'review + publish' }],
      [{ title: 'LinkedIn post' }],
    ],
  },
  {
    number: '03',
    title: 'Research AI',
    signature: 'summarize(paper) → brief',
    category: 'AI Platform',
    description:
      'Transforms research papers into structured briefs with key insights and references, backed by a React and Spring Boot application.',
    hardPart:
      'Pulling a usable brief out of a paper — summary, structured insights, and references — without dropping the citation trail.',
    impact: '5× research speed',
    tags: ['React', 'Spring Boot', 'Gemini API', 'MongoDB'],
    links: {
      github: 'https://github.com/Abhinaytechie/SmartResearchAi',
      live: 'https://smart-research-ai.vercel.app/',
    },
    color: '#ef895e',
    ink: '#3a190d',
    panel: '#ffe9dc',
    architecture: [
      [{ title: 'Research paper' }],
      [{ title: 'Spring Boot API' }],
      [{ title: 'Gemini analysis', subtitle: 'summary + insights' }],
      [
        { title: 'Structured brief' },
        { title: 'MongoDB', subtitle: 'saved research' },
      ],
    ],
  },
  {
    number: '04',
    title: 'SQL Agent',
    signature: 'ask(question) → sql',
    category: 'Backend / NLP',
    description:
      'Converts natural-language questions into SQL, executes them against a database, and returns a usable result.',
    hardPart:
      'Holding schema context across steps so the generated SQL matches the real database, then executing it instead of stopping at a guess.',
    impact: '70% faster queries',
    tags: ['Python', 'LangChain', 'SQL', 'OpenAI API'],
    links: {
      github: 'https://github.com/Abhinaytechie/Sql_Agent',
    },
    color: '#e778a8',
    ink: '#3e1026',
    panel: '#ffe4ef',
    architecture: [
      [{ title: 'Question' }],
      [{ title: 'LangChain agent', subtitle: 'schema context' }],
      [{ title: 'SQL query' }],
      [{ title: 'Database' }],
      [{ title: 'Answer' }],
    ],
  },
];

function ArchitectureDiagram({
  columns,
  title,
}: {
  columns: ArchitectureNode[][];
  title: string;
}) {
  const markerId = `project-flow-arrow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const width = 560;
  const height = 320;
  const nodeWidth = Math.min(112, width / columns.length - 16);
  const nodeHeight = 58;
  const columnWidth = width / columns.length;
  const nodes = columns.flatMap((column, columnIndex) =>
    column.map((node, rowIndex) => ({
      ...node,
      key: `${columnIndex}-${rowIndex}`,
      columnIndex,
      x: columnIndex * columnWidth + (columnWidth - nodeWidth) / 2,
      y: height / column.length * (rowIndex + 0.5) - nodeHeight / 2,
    })),
  );
  const flows = nodes.flatMap((source) => {
    const nextColumn = nodes.filter((target) => target.columnIndex === source.columnIndex + 1);
    const targets = source.connectTo
      ? source.connectTo.flatMap((index) => nextColumn[index] ? [nextColumn[index]] : [])
      : nextColumn;

    return targets.map((target) => {
      const x1 = source.x + nodeWidth + 2;
      const y1 = source.y + nodeHeight / 2;
      const x2 = target.x - 8;
      const y2 = target.y + nodeHeight / 2;
      const middle = (x1 + x2) / 2;
      return {
        key: `${source.key}-${target.key}`,
        path: `M${x1} ${y1} C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`,
      };
    });
  });

  return (
    <svg
      className="project-stack-diagram-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`${title} architecture flow`}
    >
      <defs>
        <marker
          id={markerId}
          markerWidth="8"
          markerHeight="8"
          refX="7"
          refY="4"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path d="M0 0 L8 4 L0 8 Z" />
        </marker>
      </defs>
      <g className="project-stack-diagram-flows">
        {flows.map((flow) => (
          <path key={flow.key} d={flow.path} markerEnd={`url(#${markerId})`} />
        ))}
      </g>
      {nodes.map((node) => (
        <g className="project-stack-diagram-node" key={node.key}>
          <rect x={node.x} y={node.y} width={nodeWidth} height={nodeHeight} rx="8" />
          <text
            x={node.x + nodeWidth / 2}
            y={node.y + (node.subtitle ? 24 : 34)}
            fontSize={node.title.length > 15 ? 11 : 14}
          >
            {node.title}
          </text>
          {node.subtitle && (
            <text
              className="project-stack-diagram-subtitle"
              x={node.x + nodeWidth / 2}
              y={node.y + 43}
            >
              {node.subtitle}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export default function Projects() {
  const stackRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;

    const wrappers = Array.from(stack.querySelectorAll<HTMLElement>('.project-stack-wrap'));
    const cards = Array.from(stack.querySelectorAll<HTMLElement>('.project-stack-card'));
    const shades = Array.from(stack.querySelectorAll<HTMLElement>('.project-stack-shade'));
    if (wrappers.length !== cards.length || cards.length !== shades.length) {
      console.error('Project stack markup is incomplete.');
      return;
    }

    let frameId = 0;
    const updateDepth = () => {
      frameId = 0;
      const style = getComputedStyle(stack);
      const navHeight = Number.parseFloat(style.getPropertyValue('--stack-nav-height')) || 64;
      const step = Number.parseFloat(style.getPropertyValue('--stack-step')) || 18;
      const tops = wrappers.map((wrapper) => wrapper.getBoundingClientRect().top);
      const depth = wrappers.slice(0, -1).map((_, index) => {
        const travel = tops[index + 1] - (navHeight + (index + 1) * step);
        return Math.max(0, Math.min(1, 1 - travel / (window.innerHeight * 0.75)));
      });

      depth.forEach((progress, index) => {
        cards[index].style.transform = `scale(${(1 - 0.045 * progress).toFixed(4)})`;
        shades[index].style.opacity = (0.38 * progress).toFixed(3);
      });
    };
    const scheduleDepthUpdate = () => {
      if (!frameId) frameId = window.requestAnimationFrame(updateDepth);
    };

    window.addEventListener('scroll', scheduleDepthUpdate, { passive: true });
    window.addEventListener('resize', scheduleDepthUpdate, { passive: true });
    scheduleDepthUpdate();

    return () => {
      window.removeEventListener('scroll', scheduleDepthUpdate);
      window.removeEventListener('resize', scheduleDepthUpdate);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  const openDiagram = (project: Project) => {
    setSelectedProject(project);
    dialogRef.current?.showModal();
  };
  const closeDiagram = () => dialogRef.current?.close();
  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) closeDiagram();
  };

  return (
    <section id="projects" className="project-stack-section">
      <div className="project-stack-shell">
        <div className="project-stack-intro">
          <span className="project-stack-kicker">01 / Selected work</span>
          <div>
            <h2>Systems built for real throughput.</h2>
            <p>Each project is a tool. Follow the flow from input to outcome.</p>
          </div>
        </div>

        <div className="project-stack" ref={stackRef}>
          {projects.map((project, index) => {
            const cardStyle: ProjectCardStyle = {
              '--project-color': project.color,
              '--project-ink': project.ink,
              '--project-panel': project.panel,
              '--stack-index': index,
            };

            return (
              <div
                className="project-stack-wrap"
                key={project.title}
                style={cardStyle}
              >
                <article className="project-stack-card">
                  <div className="project-stack-info">
                    <div className="project-stack-signature">
                      <span>{project.number} / {project.category}</span>
                      <code>{project.signature}</code>
                    </div>

                    <div className="project-stack-title-row">
                      <h3>{project.title}</h3>
                      <div className="project-stack-actions">
                        <a
                          className="project-stack-code"
                          href={project.links.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`View ${project.title} source code on GitHub`}
                        >
                          <Github size={15} aria-hidden="true" />
                          <span>Code</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </a>
                        {project.links.live && (
                          <a
                            className="project-stack-live"
                            href={project.links.live}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${project.title} live demo`}
                          >
                            Live
                            <ArrowUpRight size={13} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>

                    <p className="project-stack-description">{project.description}</p>

                    <div className="project-stack-tags" aria-label="Technologies">
                      {project.tags.map((tag) => <span key={tag}>{tag}</span>)}
                    </div>

                    <div className="project-stack-hard-part">
                      <span>Hard part</span>
                      <p>{project.hardPart}</p>
                      <strong>{project.impact}</strong>
                    </div>
                  </div>

                  <button
                    className="project-stack-panel"
                    type="button"
                    onClick={() => openDiagram(project)}
                    aria-label={`Click to view ${project.title} architecture`}
                    aria-haspopup="dialog"
                  >
                    <span className="project-stack-hint">Click to view architecture</span>
                    <ArchitectureDiagram columns={project.architecture} title={project.title} />
                  </button>
                  <div className="project-stack-shade" aria-hidden="true" />
                </article>
              </div>
            );
          })}
        </div>
      </div>

      <dialog
        className="project-diagram-dialog"
        ref={dialogRef}
        aria-label="Project architecture diagram"
        onClick={closeOnBackdrop}
        onClose={() => setSelectedProject(null)}
        style={selectedProject ? {
          '--project-ink': selectedProject.ink,
          '--project-panel': selectedProject.panel,
        } as ProjectDialogStyle : undefined}
      >
        {selectedProject && (
          <div className="project-diagram-dialog-content">
            <div className="project-diagram-dialog-heading">
              <div>
                <span>Architecture / {selectedProject.category}</span>
                <h3>{selectedProject.title}</h3>
              </div>
              <button
                type="button"
                className="project-diagram-dialog-close"
                onClick={closeDiagram}
                aria-label="Close architecture diagram"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <ArchitectureDiagram
              columns={selectedProject.architecture}
              title={selectedProject.title}
            />
          </div>
        )}
      </dialog>
    </section>
  );
}
