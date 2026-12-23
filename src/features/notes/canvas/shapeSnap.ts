import { Point, ShapeType, ShapeObject } from '../types';
import { generateId } from '../notesStorage';

// Re-export shape recognition from lassoTool to avoid duplication
export { recognizeShape, snapToShape } from './lassoTool';
