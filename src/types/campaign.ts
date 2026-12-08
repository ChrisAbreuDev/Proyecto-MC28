export type UserRole = 'admin' | 'dirigente';

export type Genero = 'M' | 'F';

export type NavSection = 'dashboard' | 'dirigentes' | 'mapa' | 'config';

export type Municipio =
  | 'Salcedo'
  | 'Tenares'
  | 'Villa Tapia'
  | 'D.M. Blanco Arriba'
  | 'D.M. Jamao Afuera';

export interface Simpatizante {
  id: string;
  cedula: string;
  nombre: string;
  telefono: string;
  municipio: Municipio;
  comunidad: string;
  fecha: string;
}

export interface Dirigente {
  id: string;
  nombre: string;
  cedula: string;
  telefono: string;
  municipio: Municipio;
  comunidad: string;
  simpatizantesCount: number;
  rol: UserRole;
  genero: Genero;
  usuario?: string;
  password?: string;
}

export interface AppConfig {
  cierreInscripciones: string;
  metaSimpatizantes: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}
