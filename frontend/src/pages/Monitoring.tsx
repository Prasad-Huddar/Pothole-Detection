import React, { useState, useEffect } from 'react';
import {
  MapPin, Video as VideoIcon, Image as ImgIcon, Clock, RefreshCw,
  ShieldCheck, AlertTriangle, ShieldAlert, ScanSearch, Edit3, Check, X, Gauge,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { analyticsApi } from '../services/api';
import { formatDateTime, riskColor } from '../utils/helpers';
import type { RoadSource, RoadCondition } from '../types';

const conditionColor = (c?: RoadCondition) => {
  if (c === 'Good') return '#22c55e';
  if (c === 'Bad') return '#ef4444';
  return '#f59e0b';
};

export const Monitoring: React.FC = () => {
  const navigate = useNavigate();
  const [sources, setSources] = useState<RoadSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [roadLabelInput, setRoadLabelInput] = useState('');
  const [latInput, setLatInput] = useState('18.5204');
  const [lngInput, setLngInput] = useState('73.8567');

  const fetchSources = async () => {
    setLoading(true);
    try {
      const res = await analyticsApi.getSources();
      const raw = res.data?.sources || [];
      setSources(
        raw.map((s: any) => ({
          id: s.id,
          name: s.name,
          type: s.type === 'video' ? 'video' : 'image',
          uniquePotholes: Number(s.unique_potholes ?? 0),
          highSeverity: Number(s.high ?? 0),
          mediumSeverity: Number(s.medium ?? 0),
          lowSeverity: Number(s.low ?? 0),
          smallPotholes: Number(s.small_potholes ?? 0),
          riskScore: Number(s.risk_score ?? 40),
          riskLevel: s.risk_level || 'Medium',
          roadCondition: (s.road_condition as RoadCondition) || (s.risk_level === 'High' ? 'Bad' : s.risk_level === 'Medium' ? 'Moderate' : 'Good'),
          pciScore: Number(s.pci_score ?? (s.risk_level === 'High' ? 32 : s.risk_level === 'Medium' ? 62 : 88)),
          damageCoveragePct: Number(s.damage_coverage_pct ?? 0),
          roadLabel: s.road_label || undefined,
          lastAnalyzed: s.last_analyzed || new Date().toISOString(),
          location: s.location || undefined,
        }))
      );
    } catch (err) {
      console.warn('Monitoring live fetch notice:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSources();
    const onReset = () => fetchSources();
    window.addEventListener('roadvision:reset', onReset);
    return () => window.removeEventListener('roadvision:reset', onReset);
  }, []);

  const startEditLocation = (src: RoadSource) => {
    setEditingId(src.id);
    setRoadLabelInput(src.roadLabel || src.name.replace(/\.[^/.]+$/, ''));
    setLatInput(src.location ? String(src.location.lat) : '18.5204');
    setLngInput(src.location ? String(src.location.lng) : '73.8567');
  };

  const saveLocation = async (srcId: string) => {
    try {
      const lat = parseFloat(latInput);
      const lng = parseFloat(lngInput);
      await analyticsApi.updateSourceLocation(srcId, {
        road_label: roadLabelInput,
        ...(Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : {}),
      });
      setSources((prev) =>
        prev.map((s) =>
          s.id === srcId
            ? {
                ...s,
                roadLabel: roadLabelInput,
                location: Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : s.location,
              }
            : s
        )
      );
    } catch (err) {
      console.warn('Location tag notice:', err);
    } finally {
      setEditingId(null);
    }
  };

  const goodCount = sources.filter((s) => s.roadCondition === 'Good').length;
  const modCount = sources.filter((s) => s.roadCondition === 'Moderate').length;
  const badCount = sources.filter((s) => s.roadCondition === 'Bad').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Live Corridor Health Map */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>Live Road Corridor Health & Geospatial Telemetry</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Real-time Good / Moderate / Bad surface classification across inspected road imagery & dashcam corridors
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="badge badge-low" style={{ fontSize: '0.72rem' }}>
              {sources.length} Active Corridor{sources.length === 1 ? '' : 's'}
            </span>
            <button className="btn btn-secondary btn-sm" onClick={fetchSources} style={{ gap: 6 }}>
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Sync
            </button>
          </div>
        </div>

        {sources.length === 0 ? (
          <div style={{ height: 280, background: 'var(--bg-base)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
            <div style={{ width: 52, height: 52, borderRadius: 12, background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MapPin size={24} color="var(--accent-blue)" />
            </div>
            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>No Inspected Corridors Yet</div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', maxWidth: 420 }}>
              Analyze a road photo or dashcam video in Pothole Detection or Video Analysis to evaluate road condition (Good / Moderate / Bad) and monitor corridors live.
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/detection')}>
              <ScanSearch size={14} /> Run Road Inspection
            </button>
          </div>
        ) : (
          <div style={{ padding: 20, background: 'var(--bg-base)', display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 16 }}>
            {/* Visual Corridor Radar / Plot */}
            <div style={{ position: 'relative', minHeight: 240, borderRadius: 10, border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)', overflow: 'hidden', padding: 16 }}>
              <div style={{ position: 'relative', width: '100%', height: 205 }}>
                {/* Subtle Engineering Grid */}
                {Array.from({ length: 5 }).map((_, r) => (
                  <div key={r} style={{ position: 'absolute', left: 0, right: 0, top: `${r * 25}%`, height: 1, background: 'var(--border-subtle)' }} />
                ))}
                {Array.from({ length: 6 }).map((_, c) => (
                  <div key={c} style={{ position: 'absolute', top: 0, bottom: 0, left: `${c * 20}%`, width: 1, background: 'var(--border-subtle)' }} />
                ))}

                {/* Simulated Roadway Polyline connecting corridors */}
                <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} viewBox="0 0 100 100" preserveAspectRatio="none">
                  <polyline
                    fill="none"
                    stroke="var(--accent-blue)"
                    strokeOpacity="0.35"
                    strokeWidth="1.4"
                    strokeDasharray="3 2"
                    points={sources.map((_, idx) => {
                      const x = 14 + ((idx * 23) % 74);
                      const y = 22 + ((idx * 31) % 58);
                      return `${x},${y}`;
                    }).join(' ')}
                  />
                </svg>

                {/* Corridor Nodes */}
                {sources.map((src, idx) => {
                  const x = 14 + ((idx * 23) % 74);
                  const y = 22 + ((idx * 31) % 58);
                  const col = conditionColor(src.roadCondition);
                  return (
                    <div
                      key={src.id}
                      style={{
                        position: 'absolute',
                        left: `${x}%`,
                        top: `${y}%`,
                        transform: 'translate(-50%, -50%)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: `${col}22`,
                          border: `2px solid ${col}`,
                          boxShadow: `0 0 14px ${col}66`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: col,
                          fontWeight: 800,
                          fontSize: '0.68rem',
                        }}
                      >
                        {src.pciScore}
                      </div>
                      <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 5, padding: '2px 6px', fontSize: '0.68rem', fontWeight: 700, whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>
                        {src.roadLabel || src.name.slice(0, 18)} · <span style={{ color: col }}>{src.roadCondition}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 6 }}>
                <span>Node value = Pavement Condition Index (PCI 0–100)</span>
                <span>Click "Tag Location" on any card to assign GPS coordinates</span>
              </div>
            </div>

            {/* Condition Distribution Breakdown */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'center' }}>
              {[
                { label: 'Bad Condition Roads', count: badCount, color: '#ef4444', icon: <ShieldAlert size={18} />, desc: 'Severe craters or widespread surface distress detected' },
                { label: 'Moderate Condition Roads', count: modCount, color: '#f59e0b', icon: <AlertTriangle size={18} />, desc: 'Moderate pavement wear or small pothole clusters' },
                { label: 'Good Condition Roads', count: goodCount, color: '#22c55e', icon: <ShieldCheck size={18} />, desc: 'Structurally intact surface with minimal or no defects' },
              ].map((r) => (
                <div key={r.label} style={{ background: 'var(--bg-surface)', borderRadius: 10, padding: '12px 14px', borderLeft: `4px solid ${r.color}`, border: '1px solid var(--border-subtle)', borderLeftWidth: 4, borderLeftColor: r.color, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ color: r.color, flexShrink: 0 }}>{r.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-primary)' }}>{r.label}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{r.desc}</div>
                  </div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 800, color: r.color }}>{r.count}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Road sources grid */}
      {sources.length > 0 && (
        <div>
          <div className="section-title">Inspected Road Segments & Condition Ratings</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 14 }}>
            {sources.map((src) => {
              const condCol = conditionColor(src.roadCondition);
              return (
                <div key={src.id} className="card" style={{ padding: 18 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12, gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-blue)', flexShrink: 0 }}>
                        {src.type === 'video' ? <VideoIcon size={16} /> : <ImgIcon size={16} />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {src.roadLabel || src.name}
                        </div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ textTransform: 'capitalize' }}>{src.type}</span>
                          {src.location && <span>· {src.location.lat.toFixed(3)}°, {src.location.lng.toFixed(3)}°</span>}
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: 100,
                        fontSize: '0.73rem',
                        fontWeight: 800,
                        background: `${condCol}18`,
                        border: `1px solid ${condCol}44`,
                        color: condCol,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {src.roadCondition} Condition
                    </span>
                  </div>

                  {/* Stats */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
                    {[
                      { label: 'Unique', value: src.uniquePotholes, color: 'var(--text-primary)' },
                      { label: 'High', value: src.highSeverity, color: '#ef4444' },
                      { label: 'Medium', value: src.mediumSeverity, color: '#f59e0b' },
                      { label: 'Little', value: src.smallPotholes ?? src.lowSeverity, color: '#38bdf8' },
                    ].map((s) => (
                      <div key={s.label} style={{ textAlign: 'center', background: 'var(--bg-elevated)', borderRadius: 7, padding: '8px 4px' }}>
                        <div style={{ fontSize: '1.05rem', fontWeight: 800, color: s.color }}>{s.value}</div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 1 }}>{s.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* PCI Score & Peak Risk Bars */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Gauge size={12} color={condCol} /> Pavement Condition Index (PCI)</span>
                        <span style={{ color: condCol, fontWeight: 800 }}>{src.pciScore ?? 65}/100</span>
                      </div>
                      <div className="progress-bar" style={{ height: 5 }}>
                        <div style={{ height: '100%', width: `${src.pciScore ?? 65}%`, background: condCol, borderRadius: 3 }} />
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                        <span>Peak Hazard Risk Score</span>
                        <span style={{ color: riskColor(src.riskScore), fontWeight: 700 }}>{src.riskScore}/100</span>
                      </div>
                      <div className="progress-bar" style={{ height: 5 }}>
                        <div style={{ height: '100%', width: `${src.riskScore}%`, background: riskColor(src.riskScore), borderRadius: 3 }} />
                      </div>
                    </div>
                  </div>

                  {/* Inline Road & GPS Editor */}
                  {editingId === src.id ? (
                    <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
                      <input
                        className="input"
                        placeholder="Road Name (e.g. MG Road Sector 4)"
                        value={roadLabelInput}
                        onChange={(e) => setRoadLabelInput(e.target.value)}
                        style={{ fontSize: '0.76rem', padding: '5px 8px' }}
                      />
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input className="input" placeholder="Lat" value={latInput} onChange={(e) => setLatInput(e.target.value)} style={{ fontSize: '0.74rem', padding: '4px 8px' }} />
                        <input className="input" placeholder="Lng" value={lngInput} onChange={(e) => setLngInput(e.target.value)} style={{ fontSize: '0.74rem', padding: '4px 8px' }} />
                        <button className="btn btn-primary btn-xs" onClick={() => saveLocation(src.id)} style={{ padding: '4px 8px' }}><Check size={13} /></button>
                        <button className="btn btn-ghost btn-xs" onClick={() => setEditingId(null)} style={{ padding: '4px 8px' }}><X size={13} /></button>
                      </div>
                    </div>
                  ) : null}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={11} /> {formatDateTime(src.lastAnalyzed)}
                    </span>
                    <button
                      className="btn btn-ghost btn-xs"
                      onClick={() => startEditLocation(src)}
                      style={{ fontSize: '0.73rem', color: 'var(--accent-blue)', gap: 4 }}
                    >
                      <Edit3 size={11} /> Tag Location
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
