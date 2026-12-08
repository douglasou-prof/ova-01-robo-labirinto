import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUp,
  Bot,
  Check,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  GripVertical,
  Play,
  Repeat,
  ShieldQuestion,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react'
import { Layout } from './components/Layout'
import {
  Card,
  Feedback,
  GhostButton,
  Hint,
  PrimaryButton,
  Progress,
  RestartButton,
  ScorePill,
  SectionTitle,
  StatBox,
} from './components/ui'
import { ovaConfig } from './ova.config'

type Dir = 0 | 1 | 2 | 3
type BlockType = 'avancar' | 'esq' | 'dir' | 'repetir' | 'se'

type Block =
  | { id: string; type: 'avancar' | 'esq' | 'dir' }
  | { id: string; type: 'repetir'; vezes: number; children: Block[] }
  | { id: string; type: 'se'; children: Block[] }

type Robot = { r: number; c: number; dir: Dir }
type Frame = { r: number; c: number; dir: Dir; trail: string[] }

type Phase = {
  name: string
  maze: string[]
  start: Robot
  limit: number
  hint: string
}

const DIRS: Array<[number, number]> = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
]

const PHASES: Phase[] = [
  {
    name: 'Fase 1 · Corredor reto',
    maze: ['#########', '#S.....E#', '#########'],
    start: { r: 1, c: 1, dir: 1 },
    limit: 3,
    hint: 'Use um bloco "Repetir 6 vezes" com um "Avançar" dentro para economizar blocos.',
  },
  {
    name: 'Fase 2 · Curva em L',
    maze: ['#######', '#S....#', '#####.#', '#..E..#', '#######'],
    start: { r: 1, c: 1, dir: 1 },
    limit: 9,
    hint: 'Vire à direita no fim do corredor: leste → sul → oeste.',
  },
  {
    name: 'Fase 3 · Espiral',
    maze: ['########', '#S....##', '#####.##', '#E.....#', '########'],
    start: { r: 1, c: 1, dir: 1 },
    limit: 8,
    hint: 'Com apenas 4 blocos: um "Repetir" que contém um "Se parede" (virar à direita) e um "Avançar".',
  },
]

let seq = 0
const nextId = () => `b${++seq}`

function cloneProgram(program: Block[]): Block[] {
  return program.map((block) => {
    if (block.type === 'repetir') return { ...block, children: cloneProgram(block.children) }
    if (block.type === 'se') return { ...block, children: cloneProgram(block.children) }
    return { ...block }
  })
}

function isWall(maze: string[], r: number, c: number): boolean {
  if (r < 0 || c < 0 || r >= maze.length || c >= maze[r].length) return true
  return maze[r][c] === '#'
}

function goalOf(maze: string[]): { r: number; c: number } {
  for (let r = 0; r < maze.length; r++) {
    const c = maze[r].indexOf('E')
    if (c >= 0) return { r, c }
  }
  return { r: -1, c: -1 }
}

function simulate(program: Block[], phase: Phase): { frames: Frame[]; error: string | null } {
  const frames: Frame[] = []
  const trail: string[] = []
  let robot: Robot = { ...phase.start }
  let steps = 0
  let error: string | null = null
  let done = false

  const record = () => {
    trail.push(`${robot.r},${robot.c}`)
    frames.push({ ...robot, trail: [...trail] })
  }

  const walk = (blocks: Block[], depth: number) => {
    for (const block of blocks) {
      if (error || done) return
      if (steps > 400) {
        error = 'O programa executou passos demais. Verifique se algum "Repetir" está gerando um laço infinito.'
        return
      }
      if (block.type === 'avancar') {
        const [dr, dc] = DIRS[robot.dir]
        const nr = robot.r + dr
        const nc = robot.c + dc
        steps += 1
        if (isWall(phase.maze, nr, nc)) {
          error = `O robô bateu na parede na linha ${robot.r + 1}, coluna ${robot.c + 1}.`
          return
        }
        robot = { ...robot, r: nr, c: nc }
        record()
        if (phase.maze[nr][nc] === 'E') {
          done = true
          return
        }
      } else if (block.type === 'esq') {
        robot = { ...robot, dir: ((robot.dir + 3) % 4) as Dir }
        record()
      } else if (block.type === 'dir') {
        robot = { ...robot, dir: ((robot.dir + 1) % 4) as Dir }
        record()
      } else if (block.type === 'repetir') {
        const vezes = Math.max(1, Math.min(50, block.vezes || 1))
        if (depth > 4) {
          error = 'Há muitos blocos "Repetir" aninhados. Simplifique a estrutura.'
          return
        }
        for (let i = 0; i < vezes && !error && !done; i++) walk(block.children, depth + 1)
      } else if (block.type === 'se') {
        const [dr, dc] = DIRS[robot.dir]
        if (isWall(phase.maze, robot.r + dr, robot.c + dc)) walk(block.children, depth + 1)
      }
    }
  }

  walk(program, 0)
  return { frames, error }
}

function countBlocks(program: Block[]): number {
  return program.reduce((total, block) => {
    if (block.type === 'repetir' || block.type === 'se') return total + 1 + countBlocks(block.children)
    return total + 1
  }, 0)
}

const BLOCK_META: Record<BlockType, { label: string; color: string; icon: typeof ArrowUp }> = {
  avancar: { label: 'Avançar', color: 'bg-sky-100 text-sky-800 border-sky-300', icon: ArrowUp },
  esq: { label: 'Esquerda', color: 'bg-violet-100 text-violet-800 border-violet-300', icon: CornerUpLeft },
  dir: { label: 'Direita', color: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300', icon: CornerUpRight },
  repetir: { label: 'Repetir', color: 'bg-amber-100 text-amber-900 border-amber-300', icon: Repeat },
  se: { label: 'Se parede', color: 'bg-emerald-100 text-emerald-900 border-emerald-300', icon: ShieldQuestion },
}

function newBlock(type: BlockType): Block {
  if (type === 'repetir') return { id: nextId(), type, vezes: 2, children: [] }
  if (type === 'se') return { id: nextId(), type, children: [] }
  return { id: nextId(), type }
}

function ProgramList({
  blocks,
  onChange,
  depth,
}: {
  blocks: Block[]
  onChange: (next: Block[]) => void
  depth: number
}) {
  const [over, setOver] = useState(false)

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setOver(false)
    const type = event.dataTransfer.getData('text/ova-block') as BlockType
    if (!type) return
    onChange([...blocks, newBlock(type)])
  }

  const updateChild = (id: string, next: Block) => {
    onChange(blocks.map((block) => (block.id === id ? next : block)))
  }

  const remove = (id: string) => onChange(blocks.filter((block) => block.id !== id))

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        event.stopPropagation()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
      className={`min-h-[92px] space-y-1.5 rounded-xl border-2 border-dashed p-2 transition ${
        over ? 'border-brand-500 bg-brand-50' : 'border-slate-300 bg-slate-50/70'
      }`}
    >
      {blocks.length === 0 ? (
        <p className="px-2 py-4 text-center text-xs font-semibold text-slate-400">
          Arraste ou clique nos blocos da paleta para montar seu algoritmo aqui.
        </p>
      ) : (
        blocks.map((block, index) => {
          const meta = BLOCK_META[block.type]
          const Icon = meta.icon
          return (
            <div key={block.id} className={`rounded-lg border px-2 py-1.5 ${meta.color}`}>
              <div className="flex items-center gap-2">
                <GripVertical size={14} className="shrink-0 opacity-50" aria-hidden="true" />
                <span className="text-[11px] font-black opacity-60">{index + 1}</span>
                <Icon size={15} aria-hidden="true" />
                <span className="text-xs font-extrabold">{meta.label}</span>
                {block.type === 'repetir' ? (
                  <label className="ml-auto flex items-center gap-1 text-xs font-bold">
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={block.vezes}
                      onChange={(event) =>
                        updateChild(block.id, { ...block, vezes: Number(event.target.value) || 1 })
                      }
                      className="w-14 rounded-md border border-amber-300 bg-white px-1 py-0.5 text-center text-xs font-bold text-slate-800"
                      aria-label="Quantidade de repetições"
                    />
                    <span>x</span>
                  </label>
                ) : (
                  <span className="ml-auto" />
                )}
                <button
                  type="button"
                  onClick={() => remove(block.id)}
                  aria-label={`Remover bloco ${meta.label}`}
                  className="rounded p-0.5 opacity-60 transition hover:bg-white/70 hover:opacity-100"
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>

              {(block.type === 'repetir' || block.type === 'se') && depth < 2 ? (
                <div className="mt-1.5 pl-4">
                  <ProgramList
                    blocks={block.children}
                    depth={depth + 1}
                    onChange={(children) => updateChild(block.id, { ...block, children })}
                  />
                </div>
              ) : null}
            </div>
          )
        })
      )}
    </div>
  )
}

export default function App() {
  const [phaseIndex, setPhaseIndex] = useState(0)
  const [program, setProgram] = useState<Block[]>([])
  const [robot, setRobot] = useState<Robot>(PHASES[0].start)
  const [trail, setTrail] = useState<string[]>([])
  const [running, setRunning] = useState(false)
  const [message, setMessage] = useState<{ status: 'correct' | 'wrong' | 'info'; text: string } | null>(null)
  const [score, setScore] = useState(0)
  const [completed, setCompleted] = useState<number[]>([])
  const timer = useRef<number | null>(null)

  const phase = PHASES[phaseIndex]
  const goal = useMemo(() => goalOf(phase.maze), [phase])
  const blocksUsed = countBlocks(program)

  const clearTimer = () => {
    if (timer.current !== null) {
      window.clearInterval(timer.current)
      timer.current = null
    }
  }

  const resetRun = useCallback(
    (nextPhaseIndex = phaseIndex) => {
      clearTimer()
      const nextPhase = PHASES[nextPhaseIndex]
      setRunning(false)
      setRobot(nextPhase.start)
      setTrail([])
      setMessage(null)
    },
    [phaseIndex],
  )

  useEffect(() => () => clearTimer(), [])

  const loadPhase = (index: number) => {
    setPhaseIndex(index)
    setProgram([])
    setRobot(PHASES[index].start)
    setTrail([])
    setRunning(false)
    setMessage(null)
    clearTimer()
  }

  const restart = () => {
    setProgram([])
    resetRun()
  }

  const run = () => {
    if (running) return
    if (blocksUsed === 0) {
      setMessage({ status: 'info', text: 'Monte pelo menos um bloco antes de executar o programa.' })
      return
    }
    if (blocksUsed > phase.limit) {
      setMessage({
        status: 'wrong',
        text: `Esta fase aceita no máximo ${phase.limit} blocos e seu programa tem ${blocksUsed}. Tente usar repetição para reduzir.`,
      })
      return
    }

    clearTimer()
    const { frames, error } = simulate(program, phase)
    setRunning(true)
    setMessage(null)
    setRobot(phase.start)
    setTrail([])

    if (frames.length === 0) {
      setRunning(false)
      setMessage({ status: 'wrong', text: error ?? 'O programa não gerou nenhum movimento.' })
      return
    }

    let index = 0
    timer.current = window.setInterval(() => {
      const frame = frames[index]
      setRobot({ r: frame.r, c: frame.c, dir: frame.dir })
      setTrail(frame.trail)
      index += 1
      if (index >= frames.length) {
        clearTimer()
        setRunning(false)
        const last = frames[frames.length - 1]
        if (error) {
          setMessage({ status: 'wrong', text: error })
        } else if (last.r === goal.r && last.c === goal.c) {
          setMessage({ status: 'correct', text: 'Excelente! O robô chegou à saída e completou o desafio.' })
          setScore((value) => value + 10)
          setCompleted((value) => (value.includes(phaseIndex) ? value : [...value, phaseIndex]))
        } else {
          setMessage({
            status: 'wrong',
            text: 'O robô parou antes da saída. Ajuste a quantidade de repetições ou a direção das curvas.',
          })
        }
      }
    }, 230)
  }

  return (
    <Layout>
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <span className="chip bg-brand-100 text-brand-700">Bloco A · Algoritmos</span>
          <h2 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">{ovaConfig.tituloCurto}</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{ovaConfig.subtitulo}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ScorePill score={score} total={30} />
          <span className="chip bg-slate-100 text-slate-700">
            Fases concluídas: {completed.length}/{PHASES.length}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <SectionTitle
              icon={<Bot size={18} />}
              title={phase.name}
              hint={`Limite desta fase: ${phase.limit} blocos · você usou ${blocksUsed}`}
            />
            <span className="chip bg-emerald-50 text-emerald-700">
              <Flag size={13} aria-hidden="true" /> Saída marcada
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl bg-slate-900 p-3">
            <div
              className="maze-grid mx-auto grid w-max gap-1"
              style={{ '--cols': phase.maze[0].length } as React.CSSProperties}
            >
              {phase.maze.flatMap((row, r) =>
                row.split('').map((cell, c) => {
                  const isRobot = robot.r === r && robot.c === c
                  const visited = trail.includes(`${r},${c}`)
                  const isGoal = cell === 'E'
                  const wall = cell === '#'
                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`relative grid h-9 w-9 place-items-center rounded-md sm:h-10 sm:w-10 ${
                        wall
                          ? 'bg-slate-700'
                          : isGoal
                            ? 'bg-amber-300'
                            : visited
                              ? 'bg-sky-200'
                              : 'bg-slate-100'
                      }`}
                    >
                      {isGoal ? <Flag size={16} className="text-amber-700" aria-hidden="true" /> : null}
                      {isRobot ? (
                        <span
                          className="absolute inset-0 grid place-items-center rounded-md bg-brand-600 text-white shadow-lg"
                          style={{ transform: `rotate(${robot.dir * 90}deg)` }}
                          aria-label="Robô"
                        >
                          <ArrowUp size={20} aria-hidden="true" />
                        </span>
                      ) : null}
                    </div>
                  )
                }),
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <StatBox label="Posição" value={`L${robot.r + 1} · C${robot.c + 1}`} />
            <StatBox label="Direção" value={['Norte', 'Leste', 'Sul', 'Oeste'][robot.dir]} />
            <StatBox label="Passos" value={Math.max(0, trail.length - 1)} tone="good" />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <PrimaryButton onClick={run} disabled={running}>
              <Play size={16} aria-hidden="true" /> {running ? 'Executando…' : 'Executar programa'}
            </PrimaryButton>
            <RestartButton onClick={restart} />
            <GhostButton onClick={() => loadPhase(phaseIndex)} disabled={running}>
              <Trash2 size={16} aria-hidden="true" /> Limpar
            </GhostButton>
          </div>

          {message ? (
            <div className="mt-3">
              <Feedback status={message.status}>{message.text}</Feedback>
            </div>
          ) : (
            <div className="mt-3">
              <Hint>{phase.hint}</Hint>
            </div>
          )}
        </Card>

        <Card>
          <SectionTitle icon={<Sparkles size={18} />} title="Programa do robô" hint="Monte a sequência de comandos" />

          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(Object.keys(BLOCK_META) as BlockType[]).map((type) => {
              const meta = BLOCK_META[type]
              const Icon = meta.icon
              return (
                <button
                  key={type}
                  type="button"
                  draggable
                  onDragStart={(event) => event.dataTransfer.setData('text/ova-block', type)}
                  onClick={() => setProgram((current) => [...current, newBlock(type)])}
                  className={`flex min-w-0 items-center gap-1.5 rounded-lg border px-2 py-2 text-left text-[11px] font-extrabold leading-tight transition hover:-translate-y-0.5 hover:shadow ${meta.color}`}
                >
                  <Icon size={14} className="shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{meta.label}</span>
                </button>
              )
            })}
          </div>

          <ProgramList blocks={program} onChange={setProgram} depth={0} />

          <div className="mt-3 flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Blocos: {blocksUsed}</span>
            <span>Clique ou arraste para inserir</span>
          </div>

          <div className="mt-4">
            <Progress value={completed.length} max={PHASES.length} label="Fases concluídas" />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {PHASES.map((item, index) => (
              <button
                key={item.name}
                type="button"
                onClick={() => loadPhase(index)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  index === phaseIndex
                    ? 'bg-brand-600 text-white'
                    : completed.includes(index)
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {completed.includes(index) ? <Check size={12} className="mr-1 inline" aria-hidden="true" /> : null}
                Fase {index + 1}
              </button>
            ))}
            {completed.length === PHASES.length ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-800">
                <Trophy size={13} aria-hidden="true" /> Trilha completa!
              </span>
            ) : null}
          </div>
        </Card>
      </div>
    </Layout>
  )
}
