import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { CircularProgress } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import EventNoteRoundedIcon from "@mui/icons-material/EventNoteRounded";

const API_URL = import.meta.env.VITE_API_URL;

// ⚠️ Ajusta esta ruta a la que uses en tu backend para listar citas.
const RUTA_CITAS = "/citas/hoy";

const pad = (n) => String(n).padStart(2, "0");

const aFechaLocal = (valor) => {
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const hoyLocal = () => aFechaLocal(new Date());

const hora = (valor) => {
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
};

const nombrePaciente = (p) => p?.usuario?.nombre ?? p?.nombre ?? p?.correo ?? "Paciente";
const nombreDoctor = (d) => d?.usuario?.nombre ?? d?.nombre ?? d?.correo ?? "Doctor sin nombre";

const extraerLista = (data) => {
  if (Array.isArray(data)) return data;
  for (const k of ["citas", "data"]) if (Array.isArray(data?.[k])) return data[k];
  return [];
};

const estilos = `
.ch-overlay{position:fixed;inset:0;background:rgba(11,31,58,.55);display:flex;align-items:center;justify-content:center;z-index:1300;padding:16px}
.ch-modal{background:#fff;border-radius:18px;width:100%;max-width:760px;max-height:88vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(11,31,58,.35)}
.ch-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 20px;border-bottom:1px solid #e2e8f0}
.ch-head h3{margin:0;font-size:18px;color:#0b1f3a}
.ch-head small{color:#64748b;text-transform:capitalize}
.ch-head-actions{display:flex;gap:8px}
.ch-btn{border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:6px 10px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#1e3a5f}
.ch-btn:disabled{opacity:.6;cursor:default}
.ch-body{padding:16px 20px;overflow-y:auto}
.ch-empty{text-align:center;color:#64748b;padding:30px 0;font-size:14px}
.ch-group{margin-bottom:18px}
.ch-group h4{margin:0 0 8px;font-size:14px;color:#1e3a5f;display:flex;align-items:center;gap:8px}
.ch-count{background:#e8f0fb;color:#1e3a5f;border-radius:10px;padding:1px 8px;font-size:11px;font-weight:800}
.ch-item{display:grid;grid-template-columns:64px 1fr auto;gap:10px;align-items:center;padding:9px 12px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:6px}
.ch-hora{font-weight:800;color:#0b1f3a;font-size:14px}
.ch-pac{font-size:14px;color:#0f172a}
.ch-estado{font-size:11px;font-weight:700;padding:2px 9px;border-radius:12px;background:#dbeafe;color:#1d4ed8}
.ch-estado.is-done{background:#dcfce7;color:#15803d}
.ch-estado.is-off{background:#fee2e2;color:#b91c1c}
.ch-error{background:#fee2e2;color:#b91c1c;padding:10px 12px;border-radius:10px;font-size:13px;margin-bottom:12px}
`;

export default function CitasHoyModal({ abierto, onClose }) {
  const [citas, setCitas] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const hoy = hoyLocal();
      const res = await axios.get(`${API_URL}${RUTA_CITAS}`, { params: { desde: hoy, hasta: hoy } });
      const delDia = extraerLista(res.data)
        .filter((c) => aFechaLocal(c.fecha_inicio ?? c.fecha) === hoy) // por si el backend ignora el rango
        .sort((a, b) => new Date(a.fecha_inicio ?? a.fecha) - new Date(b.fecha_inicio ?? b.fecha));
      setCitas(delDia);
    } catch (err) {
      setError(err?.response?.data?.message || "No se pudieron cargar las citas de hoy.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (abierto) cargar();
  }, [abierto, cargar]);

  const grupos = useMemo(() => {
    const mapa = new Map();
    citas.forEach((c) => {
      const clave = String(c.doctor_id ?? c.doctor?.id ?? "sin-doctor");
      if (!mapa.has(clave)) mapa.set(clave, { doctor: c.doctor, items: [] });
      mapa.get(clave).items.push(c);
    });
    return Array.from(mapa.values());
  }, [citas]);

  if (!abierto) return null;

  const fechaTexto = new Date().toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="ch-overlay" onClick={onClose}>
      <style>{estilos}</style>
      <div className="ch-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="ch-head">
          <div>
            <h3>
              <EventNoteRoundedIcon fontSize="small" style={{ verticalAlign: "-4px", marginRight: 6 }} />
              Citas de hoy ({citas.length})
            </h3>
            <small>{fechaTexto}</small>
          </div>
          <div className="ch-head-actions">
            <button type="button" className="ch-btn" onClick={cargar} disabled={cargando}>
              {cargando ? <CircularProgress size={14} /> : <RefreshRoundedIcon fontSize="inherit" />}
              Actualizar
            </button>
            <button type="button" className="ch-btn" onClick={onClose} aria-label="Cerrar">
              <CloseRoundedIcon fontSize="inherit" />
            </button>
          </div>
        </div>

        <div className="ch-body">
          {error && <div className="ch-error">{error}</div>}

          {!cargando && !error && grupos.length === 0 && (
            <div className="ch-empty">No hay citas programadas para hoy.</div>
          )}

          {grupos.map(({ doctor, items }) => (
            <div className="ch-group" key={doctor?.id ?? "sin-doctor"}>
              <h4>
                {nombreDoctor(doctor)} <span className="ch-count">{items.length}</span>
              </h4>
              {items.map((c) => {
                const estado = c.estado || "Programada";
                const clase = /cancel/i.test(estado) ? "is-off" : /complet|finaliz|atendid/i.test(estado) ? "is-done" : "";
                return (
                  <div className="ch-item" key={c.id}>
                    <span className="ch-hora">{hora(c.fecha_inicio ?? c.fecha)}</span>
                    <span className="ch-pac">{nombrePaciente(c.paciente)}</span>
                    <span className={`ch-estado ${clase}`}>{estado}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}