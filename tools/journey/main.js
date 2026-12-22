/* Entry point: hands the engine to assets/site.js, which owns the timeline. */
import { create } from './engine.js';
window.ML.engine = create;
