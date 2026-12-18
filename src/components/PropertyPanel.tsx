import React from 'react';
import { DrawElement, ElementStyle } from '../types';
import { 
  Square as SquareIcon,
} from 'lucide-react';

type AlignMode = 'left' | 'center-x' | 'right' | 'top' | 'center-y' | 'bottom';
type DistributeMode = 'horizontal' | 'vertical';

interface PropertyPanelProps {
  selectedElements: DrawElement[];
  onStyleChange: (style: Partial<ElementStyle>) => void;
  onDelete: () => void;
  onRoutingChange?: (routing: 'orthogonal' | 'straight' | 'curved') => void;
  onLineStyleChange?: (lineStyle: 'solid' | 'dashed' | 'dotted') => void;
  onStartArrowChange?: (enabled: boolean) => void;
  onTextChange?: (text: string) => void;
  onAlign?: (mode: AlignMode) => void;
  onDistribute?: (mode: DistributeMode) => void;
}

const PropertyPanel: React.FC<PropertyPanelProps> = ({
  selectedElements,
  onStyleChange,
  onDelete,
  onRoutingChange,
  onLineStyleChange,
  onStartArrowChange,
  onTextChange,
  onAlign,
  onDistribute
}) => {
  if (selectedElements.length === 0) {
    return null;
  }

  // Get style from the first selected element (for simplicity)
  const style = selectedElements[0].style;

  // Context-sensitive controls: single connector / line get styling controls,
  // multi-selection gets arrangement controls.
  const first = selectedElements[0];
  const singleArrow =
    selectedElements.length === 1 && first && first.type === 'arrow' ? first : null;
  const singleLine =
    selectedElements.length === 1 && first && first.type === 'line' ? first : null;
  
  // Available colors
  const colors = [
    '#1e1e1e', '#d62828', '#f77f00', '#fcbf49', 
    '#eae2b7', '#2a9d8f', '#264653', '#e76f51'
  ];
  
  // Available stroke widths
  const strokeWidths = [1, 2, 4, 8];

  return (
    <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 bg-white rounded-lg shadow-md p-3 flex items-center">
      <div className="mr-4">
        <p className="text-xs text-gray-500 mb-1">Stroke</p>
        <div className="flex space-x-1">
          {colors.map((color) => (
            <button
              key={color}
              className={`w-5 h-5 rounded-full ${
                style.strokeColor === color ? 'ring-2 ring-blue-500' : ''
              }`}
              style={{ backgroundColor: color }}
              onClick={() => onStyleChange({ strokeColor: color })}
            />
          ))}
        </div>
      </div>
      
      <div className="mr-4">
        <p className="text-xs text-gray-500 mb-1">Background</p>
        <div className="flex space-x-1">
          {colors.map((color) => (
            <button
              key={color}
              className={`w-5 h-5 rounded-full ${
                style.backgroundColor === color ? 'ring-2 ring-blue-500' : ''
              }`}
              style={{ backgroundColor: color }}
              onClick={() => onStyleChange({ backgroundColor: color })}
            />
          ))}
        </div>
      </div>
      
      <div className="mr-4">
        <p className="text-xs text-gray-500 mb-1">Stroke Width</p>
        <div className="flex space-x-1">
          {strokeWidths.map((width) => (
            <button
              key={width}
              className={`w-8 h-6 rounded border border-gray-300 flex items-center justify-center ${
                style.strokeWidth === width ? 'bg-gray-100 ring-1 ring-blue-500' : 'bg-white'
              }`}
              onClick={() => onStyleChange({ strokeWidth: width })}
            >
              <div 
                className="bg-black rounded-full" 
                style={{ 
                  width: Math.min(width * 2, 8), 
                  height: Math.min(width * 2, 8) 
                }}
              />
            </button>
          ))}
        </div>
      </div>
      
      <div className="mr-4">
        <p className="text-xs text-gray-500 mb-1">Fill</p>
        <div className="flex space-x-2">
          <button
            className={`w-8 h-6 rounded border border-gray-300 flex items-center justify-center ${
              style.fillStyle === 'solid' ? 'bg-gray-100 ring-1 ring-blue-500' : 'bg-white'
            }`}
            onClick={() => onStyleChange({ fillStyle: 'solid' })}
            title="Solid"
          >
            <SquareIcon size={14} className="fill-gray-700 text-gray-700" />
          </button>
          <button
            className={`w-8 h-6 rounded border border-gray-300 flex items-center justify-center ${
              style.fillStyle === 'hachure' ? 'bg-gray-100 ring-1 ring-blue-500' : 'bg-white'
            }`}
            onClick={() => onStyleChange({ fillStyle: 'hachure' })}
            title="Hachure"
          >
            <SquareIcon size={14} className="text-gray-700" />
          </button>
        </div>
      </div>
      
      <div className="mr-4">
        <p className="text-xs text-gray-500 mb-1">Opacity</p>
        <input
          type="range"
          min="0.1"
          max="1"
          step="0.1"
          value={style.opacity}
          onChange={(e) => onStyleChange({ opacity: parseFloat(e.target.value) })}
          className="w-24"
        />
      </div>
      {singleArrow && (
        <div className="mr-4">
          <p className="text-xs text-gray-500 mb-1">Label</p>
          <input
            type="text"
            value={singleArrow.text ?? ''}
            placeholder="Connector label"
            onChange={(e) => onTextChange?.(e.target.value)}
            className="h-6 w-28 rounded border border-gray-300 px-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      )}
      {singleArrow && onRoutingChange && (
        <div className="mr-4">
          <p className="text-xs text-gray-500 mb-1">Routing</p>
          <div className="flex space-x-1">
            {(['orthogonal', 'straight', 'curved'] as const).map((mode) => (
              <button
                key={mode}
                className={`px-2 h-6 rounded border border-gray-300 text-xs capitalize flex items-center justify-center ${
                  (singleArrow.routing ?? 'orthogonal') === mode
                    ? 'bg-gray-100 ring-1 ring-blue-500'
                    : 'bg-white'
                }`}
                onClick={() => onRoutingChange(mode)}
                title={mode === 'orthogonal' ? 'Elbow routing' : mode === 'straight' ? 'Direct line' : 'Smooth curve'}
              >
                {mode === 'orthogonal' ? 'Elbow' : mode === 'straight' ? 'Straight' : 'Curved'}
              </button>
            ))}
          </div>
        </div>
      )}
      {(singleArrow || singleLine) && onLineStyleChange && (
        <div className="mr-4">
          <p className="text-xs text-gray-500 mb-1">Line</p>
          <div className="flex space-x-1">
            {(['solid', 'dashed', 'dotted'] as const).map((mode) => (
              <button
                key={mode}
                className={`px-2 h-6 rounded border border-gray-300 text-xs capitalize flex items-center justify-center ${
                  ((singleArrow?.lineStyle ?? singleLine?.lineStyle) ?? 'solid') === mode
                    ? 'bg-gray-100 ring-1 ring-blue-500'
                    : 'bg-white'
                }`}
                onClick={() => onLineStyleChange(mode)}
                title={`${mode} line`}
              >
                {mode === 'solid' ? '—' : mode === 'dashed' ? '┄' : '┈'}
              </button>
            ))}
          </div>
        </div>
      )}
      {singleArrow && onStartArrowChange && (
        <div className="mr-4">
          <p className="text-xs text-gray-500 mb-1">Direction</p>
          <button
            className={`px-2 h-6 rounded border border-gray-300 text-xs flex items-center justify-center ${
              singleArrow.startArrow ? 'bg-gray-100 ring-1 ring-blue-500' : 'bg-white'
            }`}
            onClick={() => onStartArrowChange(!singleArrow.startArrow)}
            title="Toggle bidirectional arrowheads"
          >
            ↔ Both ends
          </button>
        </div>
      )}
      {selectedElements.length > 1 && onAlign && onDistribute && (
        <div className="mr-4">
          <p className="text-xs text-gray-500 mb-1">Arrange</p>
          <div className="flex space-x-1">
            {(['left', 'center-x', 'right', 'top', 'center-y', 'bottom'] as const).map((mode) => (
              <button
                key={mode}
                className="px-1.5 h-6 rounded border border-gray-300 bg-white text-[11px] text-slate-600 hover:bg-slate-50"
                onClick={() => onAlign(mode)}
                title={`Align ${mode}`}
              >
                {mode === 'left' ? '⇤' : mode === 'right' ? '⇥' : mode === 'top' ? '⇪' : mode === 'bottom' ? '⇩' : mode === 'center-x' ? '⇋' : '⇅'}
              </button>
            ))}
            <button
              className="px-1.5 h-6 rounded border border-gray-300 bg-white text-[11px] text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              onClick={() => onDistribute('horizontal')}
              disabled={selectedElements.length < 3}
              title="Distribute horizontally"
            >
              ⇆
            </button>
            <button
              className="px-1.5 h-6 rounded border border-gray-300 bg-white text-[11px] text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              onClick={() => onDistribute('vertical')}
              disabled={selectedElements.length < 3}
              title="Distribute vertically"
            >
              ⇅
            </button>
          </div>
        </div>
      )}
        <button
          className="p-2 rounded-md text-red-600 hover:bg-red-50 ml-1"
          onClick={onDelete}
          title="Delete"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
          </svg>
        </button>
    </div>
  );
};

export default PropertyPanel;