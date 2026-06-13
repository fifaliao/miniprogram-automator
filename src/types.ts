export type ConnectionMode = 'launch' | 'connect';

export interface SessionState {
  mode: ConnectionMode | null;
  miniProgram: any;
  wsEndpoint: string | null;
  projectPath: string | null;
}

export interface LaunchParams {
  cliPath?: string;
  projectPath: string;
  port?: number;
  timeout?: number;
  account?: string;
}

export interface ConnectParams {
  wsEndpoint: string;
}

export type NavigateAction = 'navigateTo' | 'redirectTo' | 'reLaunch' | 'switchTab' | 'navigateBack';
