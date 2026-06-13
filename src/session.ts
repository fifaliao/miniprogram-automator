import type { SessionState, LaunchParams, ConnectParams } from './types.js';

let state: SessionState = {
  mode: null,
  miniProgram: null,
  wsEndpoint: null,
  projectPath: null,
};

let automatorLoadPromise: Promise<any> | null = null;

async function getAutomator(): Promise<any> {
  if (!automatorLoadPromise) {
    automatorLoadPromise = import('miniprogram-automator').then(m => m.default);
  }
  return automatorLoadPromise;
}

export function getState(): Readonly<SessionState> {
  return state;
}

export async function launch(params: LaunchParams): Promise<any> {
  if (state.miniProgram) {
    throw new Error('Session already active. Call close() first.');
  }

  const automator = await getAutomator();
  const miniProgram = await automator.launch({
    cliPath: params.cliPath,
    projectPath: params.projectPath,
    port: params.port,
    timeout: params.timeout,
    account: params.account,
  });

  state = {
    mode: 'launch',
    miniProgram,
    wsEndpoint: null,
    projectPath: params.projectPath,
  };

  return miniProgram;
}

export async function connect(params: ConnectParams): Promise<any> {
  if (state.miniProgram) {
    throw new Error('Session already active. Call close() first.');
  }

  const automator = await getAutomator();
  const miniProgram = await automator.connect({
    wsEndpoint: params.wsEndpoint,
  });

  state = {
    mode: 'connect',
    miniProgram,
    wsEndpoint: params.wsEndpoint,
    projectPath: null,
  };

  return miniProgram;
}

export async function closeSession(): Promise<void> {
  if (!state.miniProgram) {
    return;
  }

  try {
    await state.miniProgram.close();
  } finally {
    state = { mode: null, miniProgram: null, wsEndpoint: null, projectPath: null };
  }
}

export function requireSession(): any {
  if (!state.miniProgram) {
    throw new Error('No active session. Use mp_launch or mp_connect first.');
  }
  return state.miniProgram;
}
