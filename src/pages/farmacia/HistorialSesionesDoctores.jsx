import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import Sidebar from "../../components/farmacia/Sidebar";
import Topbar from "../../components/farmacia/Topbar";
import { Pagination, Alert, CircularProgress } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import MedicalServicesRoundedIcon from "@mui/icons-material/MedicalServicesRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import MeetingRoomRoundedIcon from "@mui/icons-material/MeetingRoomRounded";
import DirectionsCarRoundedIcon from "@mui/icons-material/DirectionsCarRounded";
import DirectionsBusRoundedIcon from "@mui/icons-material/DirectionsBusRounded";
import LocalHospitalRoundedIcon from "@mui/icons-material/LocalHospitalRounded";
import ElevatorRoundedIcon from "@mui/icons-material/ElevatorRounded";
import NavigationRoundedIcon from "@mui/icons-material/NavigationRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import EventNoteRoundedIcon from "@mui/icons-material/EventNoteRounded";
import CitasHoyModal from "./CitasHoyModal";
import CroquisHabitaciones from "./CroquisHabitaciones";

import "./homeFarmacia.css";

const API_URL = import.meta.env.VITE_API_URL;

/* ============================================================
   ESTILOS DEL CROQUIS (plano de piso en tonos azules)
   ============================================================ */
const estilosCroquis = `
.cq-card{
  background:linear-gradient(160deg,#0b1f3a 0%,#12325c 100%);
  border-radius:22px;padding:18px;border:3px solid #0a1a31;
  box-shadow:0 14px 40px rgba(11,31,58,.28);color:#e6eefb;
}
.cq-top{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:2px 6px 14px}
.cq-floor{display:flex;align-items:center;gap:14px}
.cq-floor-title{font-size:30px;font-weight:900;letter-spacing:1px;color:#fff;line-height:1}
.cq-floor-title sup{font-size:14px;font-weight:800;margin-left:2px}
.cq-street{font-size:10px;font-weight:700;letter-spacing:2px;color:#9db6d9;text-transform:uppercase}
.cq-compass{display:flex;flex-direction:column;align-items:center;color:#7dd3fc;font-size:10px;font-weight:800}

.cq-road{background:#9fb4d1;border-radius:20px;padding:16px;position:relative}
.cq-road::before{
  content:"";position:absolute;inset:6px;border:2px dashed rgba(255,255,255,.9);
  border-radius:15px;pointer-events:none;
}
.cq-ground{background:#d6e3f5;border-radius:12px;padding:16px;position:relative}

.cq-access{
  display:inline-flex;align-items:center;justify-content:center;
  min-width:22px;height:22px;padding:0 6px;border-radius:6px;
  background:#0b1f3a;color:#fff;font-size:11px;font-weight:900;border:2px solid #fff;
  box-shadow:0 2px 6px rgba(11,31,58,.35);
}
.cq-entry-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap}
.cq-entry{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:800;color:#0b1f3a;letter-spacing:.5px}

.cq-layout{display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:16px}

.cq-building{background:#eef4fc;border:2px solid #b3c7e4;border-radius:14px;padding:16px;position:relative}
.cq-wing-title{display:inline-flex;align-items:center;gap:8px;margin:0 0 10px 2px;font-size:11px;font-weight:800;letter-spacing:.6px;color:#1e3a5f}
.cq-wing-title i{width:10px;height:10px;border-radius:3px;display:inline-block}
.cq-rooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px}
.cq-empty{background:rgba(255,255,255,.7);border:1px dashed #9db6d9;border-radius:12px;padding:18px;text-align:center;color:#64748b;font-size:12px}

/* Pasillo / vestíbulo */
.cq-hall{
  background:#fff;margin:16px -16px;padding:12px 18px;
  border-top:3px solid #b3c7e4;border-bottom:3px solid #b3c7e4;
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;position:relative;
}
.cq-hall::after{
  content:"";position:absolute;left:18px;right:18px;top:50%;height:0;
  border-top:2px dashed #dbe6f6;z-index:0;pointer-events:none;
}
.cq-hall > *{position:relative;z-index:1;background:#fff;padding:0 6px}
.cq-hall-name{font-size:11px;font-weight:900;color:#0b1f3a;letter-spacing:.8px;display:block}
.cq-hall-sub{font-size:9px;font-weight:700;color:#64748b}
.cq-valet{
  width:26px;height:26px;border-radius:50%;background:#0b1f3a;color:#fff;border:2px solid #7dd3fc;
  display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:12px;flex-shrink:0;
}
.cq-services{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.cq-pin{display:inline-flex;align-items:center;gap:6px;font-size:10px;font-weight:800;color:#1e3a5f}
.cq-pin-dot{width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 2px 6px rgba(11,31,58,.25)}
.cq-info{background:#f1f6fd;border:1px solid #c3d4ec;color:#1e3a5f;font-size:10px;font-weight:700;padding:4px 9px;border-radius:8px}

/* Consultorios */
.cq-room{
  background:#fff;border-radius:10px;border:2px solid #dc2626;padding:12px 14px;min-height:150px;
  display:flex;flex-direction:column;justify-content:space-between;position:relative;
  box-shadow:0 4px 12px rgba(220,38,38,.10);
}
.cq-room.is-on{border-color:#16a34a;box-shadow:0 4px 14px rgba(22,163,74,.16)}
.cq-door{position:absolute;left:22px;width:34px;height:5px;background:#dc2626;box-shadow:0 1px 3px rgba(0,0,0,.25)}
.cq-room.is-on .cq-door{background:#16a34a}
.cq-room.door-bottom .cq-door{bottom:-4px;border-radius:0 0 4px 4px}
.cq-room.door-top .cq-door{top:-4px;border-radius:4px 4px 0 0}
.cq-room-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
.cq-room-num{font-size:11px;font-weight:800;padding:2px 8px;border-radius:6px;background:#e8f0fb;color:#1e3a5f;letter-spacing:.5px}
.cq-room-piso{font-size:11px;color:#64748b;font-weight:600}
.cq-room-name{font-size:15px;font-weight:800;margin:4px 0 6px;line-height:1.25;word-break:break-word;color:#dc2626}
.cq-room.is-on .cq-room-name{color:#15803d}
.cq-chip{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:700;background:#fee2e2;color:#b91c1c}
.cq-chip i{width:6px;height:6px;border-radius:50%;background:#ef4444;display:inline-block}
.cq-room.is-on .cq-chip{background:#dcfce7;color:#15803d}
.cq-room.is-on .cq-chip i{background:#16a34a}
.cq-room-foot{padding-top:8px;border-top:1px dashed #cbd5e1;margin-top:8px;display:flex;align-items:center}
.cq-doc{display:flex;align-items:center;gap:8px;width:100%}
.cq-doc-info{display:flex;flex-direction:column;min-width:0;flex:1}
.cq-doc-name{font-size:12px;font-weight:700;color:#0b1f3a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cq-doc-sub{font-size:11px;color:#16a34a;font-weight:600}
.cq-free{font-size:11px;color:#94a3b8;font-style:italic}

/* Columna lateral (estacionamientos) */
.cq-side{display:flex;flex-direction:column;gap:10px}
.cq-park{border-radius:14px;padding:12px 14px;color:#fff;display:flex;align-items:center;gap:10px}
.cq-park-icon{width:34px;height:34px;border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.cq-park-name{font-size:14px;font-weight:900;display:block;letter-spacing:.3px}
.cq-park-sub{font-size:10px;font-weight:600;opacity:.95}
.cq-tag{background:#bae6fd;color:#0b3a5f;font-size:10px;font-weight:800;text-align:center;padding:3px 8px;border-radius:4px;letter-spacing:.3px}
.cq-tower{
  flex:1;border-radius:14px;padding:16px 12px;background:linear-gradient(180deg,#38bdf8 0%,#0ea5e9 100%);
  color:#06304f;display:flex;flex-direction:column;justify-content:space-between;gap:12px;
  border:2px solid #0284c7;box-shadow:0 6px 18px rgba(14,165,233,.3);
}
.cq-tower h5{margin:0;text-align:center;font-size:17px;font-weight:900;color:#06304f}
.cq-tower-box{background:rgba(255,255,255,.88);border-radius:10px;padding:9px 10px}
.cq-tower-box b{display:block;font-size:10px;font-weight:900;color:#0369a1;text-transform:uppercase;margin-bottom:3px}
.cq-tower-box p{margin:0;font-size:11px;font-weight:700;line-height:1.3;color:#06304f}
.cq-tower-foot{display:flex;justify-content:center;align-items:center;gap:8px;border-top:1px dashed rgba(6,48,79,.35);padding-top:10px}

/* Zonas inferiores */
.cq-bottom{margin-top:16px;padding-top:14px;border-top:2px dashed #9db6d9;display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px}
.cq-zone{border-radius:14px;padding:14px 16px;color:#fff;display:flex;align-items:center;gap:14px}
.cq-zone-icon{width:40px;height:40px;border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.cq-zone-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cq-zone-tag{background:rgba(255,255,255,.25);font-size:9px;font-weight:800;padding:2px 6px;border-radius:4px}

.cq-roadfoot{margin-top:14px;padding-top:10px;border-top:2px dashed rgba(255,255,255,.35);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;color:#9db6d9;font-size:10px;font-weight:700}
.cq-crosswalk{display:inline-block;width:28px;height:10px;border-radius:2px;background-image:repeating-linear-gradient(90deg,#fff 0,#fff 4px,transparent 4px,transparent 8px)}

@media (max-width:900px){
  .cq-layout{grid-template-columns:1fr}
  .cq-side{flex-direction:row;flex-wrap:wrap}
  .cq-side > *{flex:1 1 200px}
  .cq-hall{margin-left:-16px;margin-right:-16px}
}
`;

/* ============================================================
   UTILIDADES
   ============================================================ */
function fechaLocalISO(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

function inicioDeMes() {
  const hoy = new Date();
  return fechaLocalISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
}

function formatearFechaHora(iso) {
  if (!iso) return "—";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "—";

  return fecha.toLocaleString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function urlFoto(foto) {
  if (!foto) return null;
  if (/^https?:\/\//i.test(foto)) return foto;
  return `${API_URL}/dashboard-farmacia/imagen/${foto}`;
}

function mensajeError(error) {
  const datos = error.response?.data;
  const primerCampo = datos?.errors ? Object.values(datos.errors)[0] : null;
  return primerCampo?.[0] || datos?.message || "No se pudo cargar el historial de sesiones.";
}

function AvatarDoctor({ doctor }) {
  const [rota, setRota] = useState(false);
  const src = urlFoto(doctor?.foto_url);
  const inicial = (doctor?.nombre || "?").trim().charAt(0).toUpperCase();

  if (!src || rota) {
    return <span className="session-avatar-fallback">{inicial}</span>;
  }

  return (
    <img
      src={src}
      alt=""
      className="patient-avatar"
      onError={() => setRota(true)}
    />
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */
export default function HistorialSesionesDoctores() {
  const [filtros, setFiltros] = useState({
    desde: inicioDeMes(),
    hasta: fechaLocalISO(new Date()),
    doctor_id: "",
    per_page: 50,
  });
  const [busqueda, setBusqueda] = useState("");
  const [page, setPage] = useState(1);
  const [doctores, setDoctores] = useState([]);
  const [consultoriosCatalogo, setConsultoriosCatalogo] = useState([]);
  const [sesiones, setSesiones] = useState([]);
  const [sesionesActivas, setSesionesActivas] = useState([]);
  const [estadisticas, setEstadisticas] = useState({
    total: 0,
    activas: 0,
    vacias: 0,
    duracion_promedio: "—",
  });
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 50, total: 0 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [habitaciones, setHabitaciones] = useState([]);
const [ocupaciones, setOcupaciones] = useState([]);
const [actualizando, setActualizando] = useState(false);
const [ultimaActualizacion, setUltimaActualizacion] = useState(null);
const [modalCitas, setModalCitas] = useState(false);
const [aviso, setAviso] = useState("");
const [recarga, setRecarga] = useState(0);
const idsPrevios = useRef(null);

  // Catálogos (doctores y consultorios)
  useEffect(() => {
    axios
      .get(`${API_URL}/doctores-completo`)
      .then((res) => {
        const lista = Array.isArray(res.data) ? res.data : [];
        setDoctores(
          lista.map((doctor) => ({
            id: doctor.id,
            nombre: doctor.usuario?.nombre || doctor.nombre || `Doctor ${doctor.id}`,
          }))
        );
      })
      .catch(() => setDoctores([]));

    axios
      .get(`${API_URL}/consultorios`)
      .then((res) => {
        const lista = Array.isArray(res.data) ? res.data : [];
        setConsultoriosCatalogo(lista);
      })
      .catch(() => setConsultoriosCatalogo([]));
  }, []);

  // Sesiones activas para el croquis (sin filtro de fechas ni paginación).
  // Usa GET /sesiones-doctores/activas y, si la ruta aún no existe,
  // cae al listado normal filtrando las activas. Se refresca cada 30 s.
const listaDe = (res, ...claves) => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  for (const k of claves) if (Array.isArray(d?.[k])) return d[k];
  return [];
};

const refrescarCroquis = useCallback(async () => {
  setActualizando(true);
  const [rActivas, rHab, rOcup] = await Promise.allSettled([
    axios.get(`${API_URL}/sesiones-doctores/activas`),
    axios.get(`${API_URL}/habitaciones`),
    axios.get(`${API_URL}/hospitalizaciones/activas`),
  ]);

  // Sesiones activas (con fallback al listado normal)
  let activas = null;
  if (rActivas.status === "fulfilled") {
    activas = rActivas.value.data?.sesiones || [];
  } else {
    try {
      const r = await axios.get(`${API_URL}/sesiones-doctores`, { params: { per_page: 100 } });
      activas = (r.data?.sesiones || []).filter((s) => s.estado === "activa");
    } catch {
      /* si falla todo, se conserva lo que ya había en pantalla */
    }
  }

  if (activas) {
    // Detectar doctores que acaban de iniciar sesión
    if (idsPrevios.current) {
      const nuevas = activas.filter((s) => !idsPrevios.current.has(s.id));
      if (nuevas.length) {
        setAviso(`${nuevas.map((s) => s.doctor?.nombre || "Un doctor").join(", ")} inició sesión`);
      }
    }
    idsPrevios.current = new Set(activas.map((s) => s.id));
    setSesionesActivas(activas);
  }

  if (rHab.status === "fulfilled") setHabitaciones(listaDe(rHab.value, "data", "habitaciones"));
  if (rOcup.status === "fulfilled") setOcupaciones(listaDe(rOcup.value, "data"));

  setUltimaActualizacion(new Date());
  setActualizando(false);
}, []);

useEffect(() => {
  refrescarCroquis();
  const intervalo = setInterval(refrescarCroquis, 15000);
  const alVolver = () => {
    if (document.visibilityState === "visible") refrescarCroquis();
  };
  document.addEventListener("visibilitychange", alVolver);
  return () => {
    clearInterval(intervalo);
    document.removeEventListener("visibilitychange", alVolver);
  };
}, [refrescarCroquis]);

useEffect(() => {
  if (!aviso) return;
  const t = setTimeout(() => setAviso(""), 6000);
  return () => clearTimeout(t);
}, [aviso]);

  // Historial (tabla)
  useEffect(() => {
    const controlador = new AbortController();

    const cargar = async () => {
      setCargando(true);
      setError("");

      const params = {
        page,
        per_page: filtros.per_page,
      };

      if (filtros.desde) params.desde = filtros.desde;
      if (filtros.hasta) params.hasta = filtros.hasta;
      if (filtros.doctor_id) params.doctor_id = filtros.doctor_id;

      try {
        const res = await axios.get(`${API_URL}/sesiones-doctores`, {
          params,
          signal: controlador.signal,
        });

        setSesiones(res.data?.sesiones || []);
        const stats = res.data?.estadisticas || {};
        setEstadisticas({
          ...stats,
          vacias: stats.vacias ?? stats.cerradas ?? 0,
        });
        setMeta(res.data?.meta || { current_page: 1, last_page: 1, per_page: 50, total: 0 });
      } catch (err) {
        if (axios.isCancel(err) || err.code === "ERR_CANCELED") return;
        setSesiones([]);
        setError(mensajeError(err));
      } finally {
        if (!controlador.signal.aborted) setCargando(false);
      }
    };

    cargar();
    return () => controlador.abort();
  }, [filtros, page]);

  const actualizarFiltro = (campo, valor) => {
    setPage(1);
    setFiltros((prev) => ({ ...prev, [campo]: valor }));
  };

  const sesionesVisibles = sesiones.filter((sesion) => {
    const consulta = busqueda.trim().toLowerCase();
    if (!consulta) return true;
    const doctor = sesion.doctor || {};
    return [
      doctor.nombre,
      doctor.correo,
      doctor.especialidad,
      doctor.consultorio_nombre,
      ...(doctor.consultorios?.map((c) => c.nombre) || []),
    ]
      .filter(Boolean)
      .some((valor) => String(valor).toLowerCase().includes(consulta));
  });

  const fechaHoy = new Date().toLocaleDateString("es-MX", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  /* ---------- Datos del croquis ---------- */

  // Unificar catálogo de consultorios y consultorios presentes en sesiones
  const mapaConsultorios = new Map();

  consultoriosCatalogo.forEach((c) => {
    mapaConsultorios.set(String(c.id), {
      id: c.id,
      nombre: c.nombre,
      numero: c.numero,
      piso: c.piso,
      descripcion: c.descripcion,
    });
  });

  [...sesionesActivas, ...sesiones].forEach((s) => {
    (s.doctor?.consultorios || []).forEach((c) => {
      if (c && c.id && !mapaConsultorios.has(String(c.id))) {
        mapaConsultorios.set(String(c.id), {
          id: c.id,
          nombre: c.nombre,
          numero: c.numero,
          piso: c.piso,
        });
      }
    });
  });

  const todosLosConsultorios = Array.from(mapaConsultorios.values()).sort((a, b) =>
    String(a.numero ?? a.id).localeCompare(String(b.numero ?? b.id), "es", { numeric: true })
  );

  const consultoriosConEstado = todosLosConsultorios.map((c) => {
    const sesionActiva = sesionesActivas.find((s) => {
      const matchId = (s.doctor?.consultorios || []).some(
        (dc) => String(dc.id) === String(c.id) || (dc.nombre && dc.nombre === c.nombre)
      );
      const matchNombre =
        s.doctor?.consultorio_nombre &&
        c.nombre &&
        s.doctor.consultorio_nombre.toLowerCase().includes(String(c.nombre).toLowerCase());
      return matchId || matchNombre;
    });

    return {
      ...c,
      estaActivo: Boolean(sesionActiva),
      sesionActiva,
    };
  });

  const conteoActivos = consultoriosConEstado.filter((c) => c.estaActivo).length;
  const conteoVacios = consultoriosConEstado.filter((c) => !c.estaActivo).length;

  const mitadConsultorios = Math.ceil(consultoriosConEstado.length / 2);
  const consultoriosNorte = consultoriosConEstado.slice(0, mitadConsultorios);
  const consultoriosSur = consultoriosConEstado.slice(mitadConsultorios);

  const renderConsultorioRoom = (c, puerta = "bottom") => {
    const { estaActivo, sesionActiva } = c;

    return (
      <div
        key={c.id}
        className={`cq-room ${estaActivo ? "is-on" : "is-off"} door-${puerta}`}
      >
        <span className="cq-door" title="Acceso / Puerta" />

        <div>
          <div className="cq-room-head">
            <span className="cq-room-num">
              {c.numero ? `CONS. ${c.numero}` : `CONS. ${c.id}`}
            </span>
            <span className="cq-room-piso">{c.piso ? `Piso ${c.piso}` : "Nivel 1"}</span>
          </div>

          <h4 className="cq-room-name">{c.nombre}</h4>

          <span className="cq-chip">
            <i />
            {estaActivo ? "Activa" : "Vacía"}
          </span>
        </div>

        <div className="cq-room-foot">
          {estaActivo ? (
            <div className="cq-doc">
              <AvatarDoctor doctor={sesionActiva.doctor} />
              <div className="cq-doc-info">
                <span className="cq-doc-name" title={sesionActiva.doctor?.nombre}>
                  {sesionActiva.doctor?.nombre}
                </span>
                <span className="cq-doc-sub">En sesión</span>
              </div>
            </div>
          ) : (
            <span className="cq-free">Disponible · Sin médico</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="home-layout">
      <Sidebar />

      <div className="home-content-modern">
        <Topbar />

        <div className="home-container">
          <header className="pharmacy-header">
            <div>
              <div className="header-badge">
                <MedicalServicesRoundedIcon fontSize="small" />
                <span>Módulo clínico</span>
              </div>
              <h1 className="main-title">Historial de entradas y salidas</h1>
              <p className="subtitle">{fechaHoy}</p>
            </div>

            <div className="search-box">
              <SearchIcon className="search-icon" />
              <input
                type="search"
                placeholder="Buscar doctor o especialidad..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="modern-search-input"
              />
            </div>
          </header>

          <div className="session-filters">
            <div className="session-field">
              <label htmlFor="desde">Desde</label>
              <input
                id="desde"
                type="date"
                className="session-input"
                value={filtros.desde}
                max={filtros.hasta || undefined}
                onChange={(e) => actualizarFiltro("desde", e.target.value)}
              />
            </div>
            <div className="session-field">
              <label htmlFor="hasta">Hasta</label>
              <input
                id="hasta"
                type="date"
                className="session-input"
                value={filtros.hasta}
                min={filtros.desde || undefined}
                onChange={(e) => actualizarFiltro("hasta", e.target.value)}
              />
            </div>
            <div className="session-field">
              <label htmlFor="doctor">Doctor</label>
              <select
                id="doctor"
                className="session-input"
                value={filtros.doctor_id}
                onChange={(e) => actualizarFiltro("doctor_id", e.target.value)}
              >
                <option value="">Todos los doctores</option>
                {doctores.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="session-field">
              <label htmlFor="per-page">Por página</label>
              <select
                id="per-page"
                className="session-input"
                value={filtros.per_page}
                onChange={(e) => actualizarFiltro("per_page", Number(e.target.value))}
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          <div className="pharmacy-grid">
            <div className="main-card-container">
              <div className="card-header-flex">
                <div>
                  <h3>Sesiones de doctores</h3>
                  <p className="card-subtext">
                    Entradas y salidas registradas en el periodo seleccionado
                  </p>
                </div>
              </div>

              {error && (
                <Alert severity="error" sx={{ mb: 2, borderRadius: "12px" }}>
                  {error}
                </Alert>
              )}

              <div className="table-responsive-wrapper">
                <table className="pharmacy-table">
                  <thead>
                    <tr>
                      <th>Doctor</th>
                      <th>Entrada</th>
                      <th>Salida</th>
                      <th>Duración</th>
                      <th>Estado</th>
                      <th>Consultorios</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cargando ? (
                      <tr>
                        <td colSpan="6" className="empty-table-td">
                          Cargando sesiones...
                        </td>
                      </tr>
                    ) : sesionesVisibles.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="empty-table-td">
                          No hay sesiones para los filtros seleccionados.
                        </td>
                      </tr>
                    ) : (
                      sesionesVisibles.map((sesion) => {
                        const activa = sesion.estado === "activa";
                        const consultorios = sesion.doctor?.consultorios || [];
                        const consultorioNombre = sesion.doctor?.consultorio_nombre;
                        return (
                          <tr key={sesion.id}>
                            <td>
                              <div className="patient-profile">
                                <AvatarDoctor doctor={sesion.doctor} />
                                <div className="doctor-meta">
                                  <span className="patient-name">
                                    {sesion.doctor?.nombre || "Doctor sin nombre"}
                                  </span>
                                  <small>
                                    {sesion.doctor?.especialidad || sesion.doctor?.correo || "Sin especialidad"}
                                  </small>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div className="time-badge">
                                <AccessTimeRoundedIcon fontSize="inherit" />
                                <span>{formatearFechaHora(sesion.inicio_sesion)}</span>
                              </div>
                            </td>
                            <td>
                              <div className="time-badge">
                                <AccessTimeRoundedIcon fontSize="inherit" />
                                <span>{formatearFechaHora(sesion.fin_sesion)}</span>
                              </div>
                            </td>
                            <td>{activa ? "En curso" : sesion.duracion || "—"}</td>
                            <td>
                              <span
                                className={`status-chip ${activa ? "success" : "danger"}`}
                                style={{
                                  backgroundColor: activa ? "#dcfce7" : "#fee2e2",
                                  color: activa ? "#15803d" : "#b91c1c",
                                }}
                              >
                                {activa ? "Activa" : "Vacía"}
                              </span>
                            </td>
                            <td>
                              {consultorios.length > 0 ? (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                                  {consultorios.map((c) => (
                                    <span
                                      key={c.id}
                                      className="time-badge"
                                      style={{ fontWeight: 600, color: "#1e293b", backgroundColor: "#f1f5f9" }}
                                    >
                                      {c.nombre || `Cons. ${c.numero}`}
                                    </span>
                                  ))}
                                </div>
                              ) : consultorioNombre ? (
                                <span className="time-badge" style={{ fontWeight: 600, color: "#1e293b", backgroundColor: "#f1f5f9" }}>
                                  {consultorioNombre}
                                </span>
                              ) : (
                                <span style={{ color: "#94a3b8", fontSize: "13px", fontStyle: "italic" }}>
                                  Sin asignar
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="pagination-wrapper">
                <Pagination
                  count={meta.last_page || 1}
                  page={page}
                  onChange={(_, value) => setPage(value)}
                  color="primary"
                  shape="rounded"
                />
              </div>

              {/* ============================================================
                  CROQUIS DE CONSULTORIOS (plano de piso)
                  ============================================================ */}
              <style>{estilosCroquis}</style>

              <div style={{ margin: "36px 0 10px", borderTop: "2px dashed #e2e8f0", paddingTop: "26px" }}>
                <div className="card-header-flex" style={{ flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
                  <div>
                    <div className="header-badge" style={{ marginBottom: "6px" }}>
                      <MeetingRoomRoundedIcon fontSize="small" />
                      <span>Plano clínico en tiempo real</span>
                    </div>
                    <h3>Croquis de Consultorios</h3>
                    <p className="card-subtext">
                      Nombre en verde: consultorio activo · Nombre en rojo: vacío · Se actualiza cada 30 s
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "6px 12px",
                        borderRadius: "20px",
                        fontSize: "12px",
                        fontWeight: 700,
                        backgroundColor: "#dcfce7",
                        color: "#15803d",
                      }}
                    >
                      <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#16a34a" }} />
                      Activas: {conteoActivos}
                    </span>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "6px 12px",
                        borderRadius: "20px",
                        fontSize: "12px",
                        fontWeight: 700,
                        backgroundColor: "#fee2e2",
                        color: "#b91c1c",
                      }}
                    >
                      <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#ef4444" }} />
                      Vacías: {conteoVacios}
                    </span>
                     <button type="button" className="session-input" onClick={() => setModalCitas(true)}
    style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 700 }}>
    <EventNoteRoundedIcon fontSize="small" /> Citas de hoy
  </button>

  <button type="button" className="session-input" disabled={actualizando}
    onClick={() => { refrescarCroquis(); setRecarga((n) => n + 1); }}
    style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 700 }}>
    {actualizando ? <CircularProgress size={14} /> : <RefreshRoundedIcon fontSize="small" />}
    Actualizar
  </button>
                  </div>
                </div>

                <div className="cq-card">
                  {/* Título del plano */}
                  <div className="cq-top">
                    <div className="cq-floor">
                      <div>
                        <div className="cq-floor-title">
                          1<sup>ER</sup> PISO
                        </div>
                        <span className="cq-street">Plano de consultorios</span>
                      </div>
                    </div>

                    <div className="cq-compass">
                      <NavigationRoundedIcon style={{ fontSize: 22 }} />
                      <span>N</span>
                    </div>
                  </div>

                  {/* Calle perimetral */}
                  <div className="cq-road">
                    <div className="cq-ground">
                      {/* Entradas superiores */}
                      <div className="cq-entry-row">
                        <div className="cq-entry">
                          <span className="cq-access">1</span>
                          <span>ENTRADA PRINCIPAL ➔</span>
                        </div>
                        <div className="cq-entry">
                          <span>ENTRADA ESTACIONAMIENTO</span>
                          <span className="cq-access">2</span>
                        </div>
                      </div>

                      <div className="cq-layout">
                        {/* EDIFICIO */}
                        <div className="cq-building">
                          {/* Ala norte */}
                          <div className="cq-wing-title">
                            <i style={{ backgroundColor: "#2563eb" }} />
                            PABELLÓN NORTE · CONSULTAS Y ESPECIALIDADES
                          </div>

                          {consultoriosNorte.length === 0 ? (
                            <div className="cq-empty">Sin consultorios en este sector</div>
                          ) : (
                            <div className="cq-rooms">
                              {consultoriosNorte.map((c) => renderConsultorioRoom(c, "bottom"))}
                            </div>
                          )}

                          {/* Vestíbulo / pasillo central */}
                          <div className="cq-hall">
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span className="cq-valet" title="Valet / Acceso principal">
                                V
                              </span>
                              <div>
                                <span className="cq-hall-name">VESTÍBULO PRINCIPAL</span>
                                <span className="cq-hall-sub">CORREDOR CENTRAL · DISTRIBUIDOR CLÍNICO</span>
                              </div>
                            </div>

                            <div className="cq-services">
                              <span className="cq-pin">
                                <span className="cq-pin-dot" style={{ backgroundColor: "#0ea5e9" }}>
                                  <ElevatorRoundedIcon style={{ fontSize: 14 }} />
                                </span>
                                ASCENSOR
                              </span>
                              <span className="cq-pin">
                                <span className="cq-pin-dot" style={{ backgroundColor: "#6366f1" }}>
                                  <ElevatorRoundedIcon style={{ fontSize: 14 }} />
                                </span>
                                ASCENSOR
                              </span>
                              <span className="cq-info">Módulo de información</span>
                            </div>
                          </div>

                          {/* Ala sur */}
                          <div className="cq-wing-title">
                            <i style={{ backgroundColor: "#6366f1" }} />
                            PABELLÓN SUR · CONSULTORIOS GENERALES
                          </div>

                          {consultoriosSur.length === 0 ? (
                            <div className="cq-empty">
                              {consultoriosNorte.length === 0
                                ? "No se encontraron consultorios registrados."
                                : "Todos los consultorios están ubicados en el Pabellón Norte."}
                            </div>
                          ) : (
                            <div className="cq-rooms">
                              {consultoriosSur.map((c) => renderConsultorioRoom(c, "top"))}
                            </div>
                          )}
<CroquisHabitaciones habitaciones={habitaciones} ocupaciones={ocupaciones} />
                          {/* Zonas inferiores */}
                          <div className="cq-bottom">
                            <div
                              className="cq-zone"
                              style={{
                                background: "linear-gradient(135deg,#1d4ed8,#2563eb)",
                                boxShadow: "0 4px 14px rgba(37,99,235,.35)",
                              }}
                            >
                              <div className="cq-zone-icon" style={{ color: "#1d4ed8" }}>
                                <DirectionsCarRoundedIcon fontSize="small" />
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="cq-zone-row">
                                  <span style={{ fontSize: 15, fontWeight: 900 }}>Pediatría</span>
                                  <span className="cq-access" style={{ minWidth: 20, height: 20 }}>
                                    4
                                  </span>
                                </div>
                                <span style={{ fontSize: 11, fontWeight: 800, display: "block", marginTop: 2 }}>
                                  CENTRO DE ATENCIÓN PEDIÁTRICA
                                </span>
                                <span style={{ fontSize: 10, opacity: 0.9 }}>Estacionamiento y guardería</span>
                              </div>
                            </div>

                            <div
                              className="cq-zone"
                              style={{
                                background: "linear-gradient(135deg,#0b1f3a,#173a68)",
                                boxShadow: "0 4px 14px rgba(11,31,58,.4)",
                              }}
                            >
                              <div className="cq-zone-icon" style={{ color: "#0b1f3a" }}>
                                <LocalHospitalRoundedIcon fontSize="small" />
                              </div>
                              <div style={{ flex: 1 }}>
                                <div className="cq-zone-row">
                                  <span style={{ fontSize: 13, fontWeight: 900 }}>ZONA DE BAJADAS</span>
                                  <span
                                    style={{
                                      background: "#7dd3fc",
                                      color: "#0b1f3a",
                                      fontSize: 9,
                                      fontWeight: 900,
                                      padding: "2px 6px",
                                      borderRadius: 4,
                                    }}
                                  >
                                    URGENCIAS
                                  </span>
                                  <span className="cq-valet" style={{ width: 20, height: 20, fontSize: 10 }}>
                                    V
                                  </span>
                                </div>
                                <span style={{ fontSize: 11, fontWeight: 700, display: "block", marginTop: 2 }}>
                                  Acceso prioritario de ambulancias y trauma
                                </span>
                                <span style={{ fontSize: 10, opacity: 0.9 }}>
                                  Conexión directa con la Torre Quirúrgica
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* COLUMNA LATERAL: ESTACIONAMIENTOS */}
                        <div className="cq-side">
                          <div
                            className="cq-park"
                            style={{
                              background: "linear-gradient(135deg,#0891b2,#06b6d4)",
                              boxShadow: "0 4px 12px rgba(8,145,178,.35)",
                            }}
                          >
                            <div className="cq-park-icon" style={{ color: "#0891b2" }}>
                              <DirectionsCarRoundedIcon fontSize="small" />
                            </div>
                            <div>
                              <span className="cq-park-name">Norte</span>
                              <span className="cq-park-sub">Estacionamiento general</span>
                            </div>
                          </div>

                          <div className="cq-tag">━ Camino del Jardín ━</div>

                          <div className="cq-tower">
                            <div>
                              <div
                                style={{
                                  width: 42,
                                  height: 42,
                                  borderRadius: "50%",
                                  background: "#fff",
                                  color: "#0284c7",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  margin: "0 auto 10px",
                                  boxShadow: "0 2px 8px rgba(0,0,0,.12)",
                                }}
                              >
                                <DirectionsCarRoundedIcon />
                              </div>
                              <h5>Emergencia</h5>

                              <div className="cq-tower-box" style={{ marginTop: 10 }}>
                                <b>Urgencias</b>
                                <p>Estacionamiento en el primer piso</p>
                              </div>

                              <div className="cq-tower-box" style={{ marginTop: 8 }}>
                                <p style={{ fontSize: 10 }}>Torre quirúrgica y consultas de urgencias 24 h</p>
                              </div>
                            </div>

                            <div className="cq-tower-foot">
                              <DirectionsBusRoundedIcon style={{ fontSize: 20 }} />
                              <span className="cq-access">3</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Pie de calle */}
                    <div className="cq-roadfoot" style={{ position: "relative", zIndex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span className="cq-crosswalk" />
                        <span>PASO PEATONAL CLÍNICO</span>
                      </div>
                      <span>RUTA PERIMETRAL · CLÍNICA Y FARMACIA CLINICONNECT</span>
                    </div>
                  </div>
                </div>
                {aviso && <Alert severity="info" sx={{ mb: 1.5, borderRadius: "12px" }}>{aviso}</Alert>}
{ultimaActualizacion && (
  <p className="card-subtext" style={{ margin: "0 0 10px" }}>
    Última actualización: {ultimaActualizacion.toLocaleTimeString("es-MX")}
  </p>
)}
              </div>
            </div>

            <aside className="quick-sidebar">
              <div className="sidebar-card metric">
                <div className="metric-icon-box blue">
                  <PeopleAltRoundedIcon />
                </div>
                <div className="metric-details">
                  <span className="metric-label">Sesiones</span>
                  <h3 className="metric-value">{estadisticas.total ?? 0}</h3>
                </div>
              </div>

              <div className="sidebar-card metric">
                <div className="metric-icon-box green">
                  <LoginRoundedIcon />
                </div>
                <div className="metric-details">
                  <span className="metric-label">Activas</span>
                  <h3 className="metric-value">{estadisticas.activas ?? 0}</h3>
                </div>
              </div>

              <div className="sidebar-card metric">
                <div className="metric-icon-box red">
                  <LogoutRoundedIcon />
                </div>
                <div className="metric-details">
                  <span className="metric-label">Vacías</span>
                  <h3 className="metric-value">{estadisticas.vacias ?? estadisticas.cerradas ?? 0}</h3>
                </div>
              </div>

              <div className="sidebar-card metric">
                <div className="metric-icon-box blue">
                  <AccessTimeRoundedIcon />
                </div>
                <div className="metric-details">
                  <span className="metric-label">Duración promedio</span>
                  <h3 className="metric-value">{estadisticas.duracion_promedio || "—"}</h3>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
      <CitasHoyModal abierto={modalCitas} onClose={() => setModalCitas(false)} />
    </div>
  );
}