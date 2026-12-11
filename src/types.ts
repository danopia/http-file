/**
 * Types used by the rest of this library.
 * Some types describe compatibility with scripts in http files.
 *
 * @module
 */

/** Interface used by generated wrapper code */
export interface HttpScriptApi {
  // building
  addStep(opts: StepOpts): void;
  addPlugin(plugin: PluginRegistration | { plugin: PluginRegistration }): void;
  runNow(): Promise<void>;
  // inspecting
  readonly steps: Array<StepOpts>;
  readonly plugins: Array<PluginRegistration>;
  readonly name: string;
};

/** The client interface that embedded scripts can reference */
export interface Client {
  // Standard .http API
  global: Variables;
  assert(expr: unknown, msg?: string): asserts expr;
  log(text: string): void;
  test(title: string, callback: () => void): void;
  // Extra API for our runtime
  performStep(opts: StepOpts): Promise<void>;
};
export interface Variables extends Iterable<readonly [string, string]> {
  /** Saves the variable with the varName name to the storage and sets its value to varValue */
  set(varName: string, varValue: string): void;
  /** Returns the value of the varName variable */
  get(varName: string): string | undefined;
  /** Checks whether the global object has no variables defined */
  isEmpty(): boolean;
  /** Removes the varName variable from the variables storage */
  clear(varName: string): void;
  /** Removes all variables from the variables storage */
  clearAll(): void;
}

type TimeoutDuration = {
  /** By default, the timeout values are in seconds, but you can add an explicit unit of time */
  value: number;
  /** ms for milliseconds, s for seconds, m for minutes, for example 100 ms or 5 m. */
  unit: string | null;
};

/** An http request definition parsed out of a .http file */
export type HttpBlock = {
  name: string;
  tags: {
    'connection-timeout'?: TimeoutDuration;
    'no-auto-encoding'?: boolean;
    'no-cookie-jar'?: boolean;
    'no-log'?: boolean;
    'no-redirect'?: boolean;
    'timeout'?: TimeoutDuration;
  };
  method: string;
  url: string;
  headers: Array<[string, string]>;
  body: string;
  preScript: string;
  postScript: string;
};

export type StepOpts = RunStepOpts | HttpStepOpts;

export type RunStepOpts = {
  type: 'run';
  name: string;
  childScript: HttpScriptApi;
}
export type HttpStepOpts = {
  type?: 'http';
  name: string;
  method: string;
  url: string;
  headers: Array<[string, string]>;
  body?: string;
  redirect?: RequestRedirect,
  preScript?: (client: Client, request: HttpRequestPre) => void | Promise<void>;
  postScript?: (client: Client, request: HttpRequestPost, response: HttpResponse) => void | Promise<void>;
};

/** Interface implemented by http-file plugins at the top level */
export interface PluginRegistration {
  name: string;
  denoFlags?: Array<string>;
  create(props: PluginProps): PluginInstance | Promise<PluginInstance>;
};

export type PluginProps = {
  client: Client;
  script: HttpScriptApi;
};

/** Interface implemented by http-file plugins in the context of a particular Client */
export interface PluginInstance {
  close?: () => void | Promise<void>;
  emitLog?: (text: string) => void | Promise<void>;
  wrapFile?: (name: string, callable: () => Promise<void>) => Promise<void>;
  wrapStep?: (name: string, callable: () => Promise<void>) => Promise<void>;
  wrapFetch?: (callable: (request: Request) => Promise<Response>, request: Request) => Promise<Response>;
  wrapTest?: (name: string, callable: () => void | Promise<void>) => Promise<void>;
};

// Various API expected by embedded scripts

type Substitutable = {
  getRaw: () => string;
  tryGetSubstituted: () => string;
};
type NamedArray<T extends {name: string}> = {
  all: () => Array<T>;
  findByName: (name: string) => T | null;
};

export type HeaderPre = {
  name: string;
  getRawValue: () => string;
  tryGetSubstitutedValue: () => string;
};
export type HeaderPost = {
  name: string;
  value: () => string;
};

// https://www.jetbrains.com/help/idea/http-response-reference.html#request-properties
type HttpRequestCommon = {
  environment: Variables;
  method: string;
  variables: Variables;
  // iteration()
  // templateValue(Integer)
};
export type HttpRequestPre = HttpRequestCommon & {
  body: Substitutable;
  url: Substitutable;
  headers: NamedArray<HeaderPre>;
};
export type HttpRequestPost = HttpRequestCommon & {
  body: () => string;
  url: () => string;
  headers: NamedArray<HeaderPost>;
};

export type HttpResponse = {
  // deno-lint-ignore no-explicit-any
  body: any;
  // headers: Headers;
  status: number;
  contentType: {
    mimeType: string;
    charset: string;
  };
};
