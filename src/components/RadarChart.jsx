import React from 'react';

const AXES = ['Coding', 'Data & AI', 'Cloud & DevOps', 'System Design', 'Product & Comm'];

export default function RadarChart({ userRadar = {}, targetRadar = {}, roleTitle = 'Target Role' }) {
  const size = 300;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 102;
  const levels = [25, 50, 75, 100];

  const getPoint = (index, value) => {
    const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, value)) / 100) * radius;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  const toPath = (valuesObj) =>
    AXES.map((axis, i) => getPoint(i, valuesObj[axis] ?? 0).join(',')).join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[300px] overflow-visible">
        {levels.map((lvl) => (
          <polygon
            key={lvl}
            points={AXES.map((_, i) => getPoint(i, lvl).join(',')).join(' ')}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1"
          />
        ))}

        {AXES.map((axis, i) => {
          const [x, y] = getPoint(i, 100);
          const [lx, ly] = getPoint(i, 120);
          return (
            <g key={axis}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-600 text-[10px] font-semibold"
              >
                {axis}
              </text>
            </g>
          );
        })}

        {/* Target Role Polygon */}
        <polygon
          points={toPath(targetRadar)}
          fill="rgba(99, 102, 241, 0.14)"
          stroke="#6366f1"
          strokeWidth="2"
          strokeDasharray="4 3"
        />

        {/* User Profile Polygon */}
        <polygon
          points={toPath(userRadar)}
          fill="rgba(16, 185, 129, 0.24)"
          stroke="#059669"
          strokeWidth="2.5"
        />

        {AXES.map((axis, i) => {
          const [ux, uy] = getPoint(i, userRadar[axis] ?? 0);
          return <circle key={axis} cx={ux} cy={uy} r="3.5" fill="#059669" />;
        })}
      </svg>

      <div className="mt-2 flex items-center gap-5 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" />
          Your Profile
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-indigo-500 bg-indigo-100" />
          {roleTitle}
        </span>
      </div>
    </div>
  );
}
