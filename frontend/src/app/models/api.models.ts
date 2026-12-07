export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  tipo: 'admin' | 'autor';
  cursos?: { id: number; nome: string }[];
  disciplinas?: { id: number; nome: string }[];
}

export interface Curso {
  id: number;
  nome: string;
  descricao?: string;
  formato_aula: 'presencial' | 'EAD' | 'semi-presencial';
}

export interface Disciplina {
  id: number;
  nome: string;
  descricao?: string;
  carga_horaria: number;
  turno: 'Vespertino' | 'Noturno';
  curso_id: number;
}

export interface OpcaoQuestao {
  id?: number;
  texto: string;
  correta: boolean;
}

export interface Questao {
  id: number;
  tipo: 'aberta' | 'multipla_escolha';
  dificuldade: 'facil' | 'media' | 'dificil';
  descricao: string;
  disciplina_id: number;
  autor_id: number;
  qtd_opcoes?: number;
  opcoes?: OpcaoQuestao[];
}

export interface AvaliacaoQuestaoItem {
  questao_id: number;
  valor_questao: number;
  tipo?: string;
  descricao?: string;
}

export interface Avaliacao {
  id: number;
  curso_id: number;
  disciplina_id: number;
  autor_id: number;
  docente?: string;
  semestre: string;
  data_avaliacao: string;
  data_elaboracao: string;
  tipo: string;
  valor: number;
  qtd_multipla_escolha: number;
  qtd_abertas: number;
  questoes: AvaliacaoQuestaoItem[];
}

export interface TemplateAvaliacao {
  id: number;
  nome: string;
  nome_arquivo: string;
}