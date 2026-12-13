// Real three.js with a renderer that draws nothing, so the scene code can run in Node.
export * from './three.module.min.js';
export class WebGLRenderer {
  constructor() { this.shadowMap = {}; }
  setPixelRatio() {} setSize() {} render() {}
}
