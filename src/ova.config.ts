export type OvaConfig = {
  numero: number
  slug: string
  titulo: string
  tituloCurto: string
  subtitulo: string
  disciplina: string
  disciplinasVinculadas: string[]
  descricao: string
  objetivos: string[]
  publico: string
  categoria: string
  autor: {
    nome: string
    cargo: string
    instituicao: string
    campus: string
  }
  ano: number
  licencaConteudo: string
  licencaCodigo: string
  repoUrl: string
}

export const ovaConfig: OvaConfig = {
  numero: 1,
  slug: "ova-01-robo-labirinto",
  titulo: "Robô no Labirinto — Programação por Blocos",
  tituloCurto: "Robô no Labirinto",
  subtitulo: "Monte algoritmos com blocos visuais e leve o robô até a saída.",
  disciplina: "Algoritmos e Lógica de Programação",
  disciplinasVinculadas: ["Algoritmos e Lógica de Programação", "Programação"],
  descricao:
    "Ambiente de programação em blocos em que o estudante monta uma sequência de instruções para conduzir um robô por labirintos progressivos, praticando sequência, repetição e decisão.",
  objetivos: [
    "Compreender a execução sequencial de instruções por um computador.",
    "Utilizar estruturas de repetição para reduzir a quantidade de comandos.",
    "Aplicar estruturas condicionais simples na resolução de problemas.",
    "Desenvolver o raciocínio algorítmico por meio de depuração e testes.",
  ],
  publico: 'Estudantes de 14 a 17 anos (Ensino Médio Técnico)',
  categoria: 'Produção Didático-Tecnológica / Objeto Virtual de Aprendizagem (OVA)',
  autor: {
    nome: "Douglas Barbosa Sousa",
    cargo: "Docente EBTT",
    instituicao: "Instituto Federal do Paraná (IFPR)",
    campus: "Campus Assis Chateaubriand",
  },
  ano: 2026,
  licencaConteudo: 'Creative Commons CC BY-NC-SA 4.0',
  licencaCodigo: 'MIT',
  repoUrl: "https://github.com/douglasou-prof/ova-01-robo-labirinto",
}
