import React from 'react';
import { ShieldCheck, AlertTriangle, ShieldAlert, Gauge } from 'lucide-react';
import type { RoadConditionReport } from '../types';

interface RoadConditionBannerProps {
  report: RoadConditionReport;
  compact?: boolean;
}

export const RoadConditionBanner: React.FC<RoadConditionBannerProps> = ({ report, compact = false }) => {
  const isGood = report.condition === 'Good';
  const isModerate = report.condition === 'Moderate';

  const color = isGood ? '#22c55e' : isModerate ? '#f59e0b' : '#ef4444';
  const bgTint = isGood
    ? 'rgba(34, 197, 94, 0.08)'
    : isModerate
    ? 'rgba(245, 158, 11, 0.09)'
    : 'rgba(239, 68, 68, 0.09)';
  const borderTint = isGood
    ? 'rgba(34, 197, 94, 0.32)'
    : isModerate
    ? 'rgba(245, 158, 11, 0.35)'
    : 'rgba(239, 68, 68, 0.35)';

  const Icon = isGood ? ShieldCheck : isModerate ? AlertTriangle : ShieldAlert;

  return (
    <div
      className="card"
      style={{
        padding: compact ? '14px 16px' : '16px 18px',
        border: `1.5px solid ${borderTint}`,
        background: bgTint,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {/* Top Row: Condition Verdict + PCI Score Meter */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 11,
              background: `${color}22`,
              border: `1px solid ${color}55`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color,
              flexShrink: 0,
            }}
          >
            <Icon size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Road Surface Health Verdict
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
              <span style={{ fontSize: '1.15rem', fontWeight: 800, color }}>
                {report.conditionLabel}
              </span>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: color,
                  color: '#ffffff',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                {report.condition}
              </span>
            </div>
          </div>
        </div>

        {/* Pavement Condition Index (PCI) Gauge */}
        <div
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 10,
            padding: '8px 14px',
            minWidth: 165,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: 4 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
              <Gauge size={12} color={color} /> PCI Index
            </span>
            <span style={{ fontWeight: 800, fontSize: '0.88rem', color }}>{report.pciScore} / 100</span>
          </div>
          <div className="progress-bar" style={{ height: 6 }}>
            <div
              className="progress-bar-fill"
              style={{ width: `${report.pciScore}%`, background: color }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.62rem', color: 'var(--text-muted)', marginTop: 3 }}>
            <span>Bad &lt;45</span>
            <span>Mod 45–74</span>
            <span>Good 75+</span>
          </div>
        </div>
      </div>

      {/* Surface Observation Summary */}
      <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
        {report.summary}
      </div>

      {/* Defect Size & Surface Exposure Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
        {[
          { label: 'Little / Small', value: report.smallPotholes, color: '#38bdf8' },
          { label: 'Medium Size', value: report.mediumPotholes, color: '#f59e0b' },
          { label: 'Large Craters', value: report.largePotholes, color: '#ef4444' },
          { label: 'Surface Affected', value: `${report.damageCoveragePct.toFixed(1)}%`, color },
        ].map((m) => (
          <div
            key={m.label}
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 8,
              padding: '8px 10px',
            }}
          >
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600 }}>{m.label}</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: m.color, marginTop: 2 }}>{m.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
