import { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "../../components/farmacia/Sidebar";
import Topbar from "../../components/farmacia/Topbar";
import { Pagination, Alert } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import MedicalServicesRoundedIcon from "@mui/icons-material/MedicalServicesRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import MeetingRoomRoundedIcon from "@mui/icons-material/MeetingRoomRounded";
import DirectionsCarRoundedIcon from "@mui/icons-material/DirectionsCarRounded";
import LocalHospitalRoundedIcon from "@mui/icons-material/LocalHospitalRounded";
import ElevatorRoundedIcon from "@mui/icons-material/ElevatorRounded";
import NavigationRoundedIcon from "@mui/icons-material/NavigationRounded";

import "./homeFarmacia.css";

const API_URL = import.meta.env.VITE_API_URL;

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
  const [estadisticas, setEstadisticas] = useState({
    total: 0,
    activas: 0,
    vacias: 0,
    duracion_promedio: "—",
  });
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 50, total: 0 });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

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

  sesiones.forEach((s) => {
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

  const todosLosConsultorios = Array.from(mapaConsultorios.values());

  const consultoriosConEstado = todosLosConsultorios.map((c) => {
    const sesionActiva = sesiones.find((s) => {
      if (s.estado !== "activa") return false;
      const matchId = (s.doctor?.consultorios || []).some(
        (dc) => String(dc.id) === String(c.id) || dc.nombre === c.nombre
      );
      const matchNombre =
        s.doctor?.consultorio_nombre &&
        s.doctor.consultorio_nombre.toLowerCase().includes(c.nombre.toLowerCase());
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

  const renderConsultorioRoom = (c, posicionPuerta = "bottom") => {
    const { estaActivo, sesionActiva } = c;
    return (
      <div
        key={c.id}
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          border: `2px solid ${estaActivo ? "#16a34a" : "#dc2626"}`,
          boxShadow: estaActivo
            ? "0 4px 14px rgba(22, 163, 74, 0.16)"
            : "0 4px 14px rgba(220, 38, 38, 0.12)",
          padding: "14px 16px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          minHeight: "155px",
        }}
      >
        {/* Puerta arquitectónica hacia el pasillo */}
        <div
          style={{
            position: "absolute",
            ...(posicionPuerta === "bottom" ? { bottom: -2 } : { top: -2 }),
            left: "24px",
            width: "34px",
            height: "4px",
            backgroundColor: estaActivo ? "#16a34a" : "#dc2626",
            borderRadius: posicionPuerta === "bottom" ? "0 0 4px 4px" : "4px 4px 0 0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
          }}
          title="Acceso / Puerta"
        />

        <div>
          {/* Header del cuarto */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "8px",
            }}
          >
            <span
              style={{
                fontSize: "11px",
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: "6px",
                backgroundColor: "#f1f5f9",
                color: "#334155",
                letterSpacing: "0.5px",
              }}
            >
              {c.numero ? `CONS. ${c.numero}` : `CONS. ${c.id}`}
            </span>
            <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>
              {c.piso ? `Piso ${c.piso}` : "Nivel 1"}
            </span>
          </div>

          {/* NOMBRE DEL CONSULTORIO (PINTE DE ROJO SI ESTÁ VACÍO Y VERDE SI ESTÁ ACTIVA) */}
          <h4
            style={{
              color: estaActivo ? "#15803d" : "#dc2626",
              fontSize: "15px",
              fontWeight: 800,
              margin: "6px 0 6px 0",
              wordBreak: "break-word",
              lineHeight: 1.25,
            }}
          >
            {c.nombre}
          </h4>

          {/* Badge de Estado */}
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "2px 8px",
              borderRadius: "12px",
              fontSize: "11px",
              fontWeight: 700,
              backgroundColor: estaActivo ? "#dcfce7" : "#fee2e2",
              color: estaActivo ? "#15803d" : "#b91c1c",
              marginBottom: "8px",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                backgroundColor: estaActivo ? "#16a34a" : "#ef4444",
              }}
            />
            {estaActivo ? "Activa" : "Vacía"}
          </span>
        </div>

        {/* Detalle del Doctor o Estado */}
        <div
          style={{
            paddingTop: "8px",
            borderTop: "1px dashed #e2e8f0",
            display: "flex",
            alignItems: "center",
            marginTop: "6px",
          }}
        >
          {estaActivo ? (
            <div style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%" }}>
              <AvatarDoctor doctor={sesionActiva.doctor} />
              <div style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1 }}>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#1e293b",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                  title={sesionActiva.doctor?.nombre}
                >
                  {sesionActiva.doctor?.nombre}
                </span>
                <span style={{ fontSize: "11px", color: "#16a34a", fontWeight: 600 }}>
                  En sesión
                </span>
              </div>
            </div>
          ) : (
            <span style={{ fontSize: "11px", color: "#94a3b8", fontStyle: "italic" }}>
              Disponible · Sin médico
            </span>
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

              {/* CROQUIS DE CONSULTORIOS */}
              <div style={{ margin: "36px 0 10px", borderTop: "2px dashed #e2e8f0", paddingTop: "26px" }}>
                <div className="card-header-flex" style={{ flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
                  <div>
                    <div className="header-badge" style={{ marginBottom: "6px" }}>
                      <MeetingRoomRoundedIcon fontSize="small" />
                      <span>Plano Clínico en Tiempo Real</span>
                    </div>
                    <h3>Croquis de Consultorios</h3>
                    <p className="card-subtext">
                      Distribución física de consultorios: Nombre en verde (Activa) · Nombre en rojo (Vacía)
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
                  </div>
                </div>

                {/* CONTENEDOR DEL CROQUIS (CAMPUS FLOOR PLAN / WAYFINDING MAP) */}
                <div
                  style={{
                    backgroundColor: "#3a3734",
                    borderRadius: "22px",
                    padding: "16px",
                    boxShadow: "0 12px 36px rgba(0,0,0,0.18)",
                    position: "relative",
                    border: "3px solid #292524",
                    overflow: "hidden",
                  }}
                >
                  {/* Franja superior de calle perimetral y accesos */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "6px 12px 12px",
                      borderBottom: "2px dashed rgba(255,255,255,0.4)",
                      marginBottom: "14px",
                      color: "#f8fafc",
                      fontSize: "11px",
                      fontWeight: 700,
                      letterSpacing: "0.5px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span
                        style={{
                          backgroundColor: "#475569",
                          color: "#ffffff",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          border: "1px solid #64748b",
                          fontSize: "10px",
                        }}
                      >
                        [ 1 ]
                      </span>
                      <span>ENTRADA PRINCIPAL NORTE ➔</span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#e2e8f0" }}>
                      <NavigationRoundedIcon style={{ fontSize: "16px", color: "#38bdf8" }} />
                      <span>NORTE ⬆</span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ color: "#cbd5e1", fontSize: "10px" }}>CIRCULACIÓN 20 KM/H</span>
                      <span
                        style={{
                          backgroundColor: "#475569",
                          color: "#ffffff",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          border: "1px solid #64748b",
                          fontSize: "10px",
                        }}
                      >
                        [ 2 ]
                      </span>
                    </div>
                  </div>

                  {/* PLANO INTERIOR DEL CAMPUS (BASE ARQUITECTÓNICA BEIGE / TAUPE) */}
                  <div
                    style={{
                      backgroundColor: "#e7e0d3",
                      borderRadius: "16px",
                      padding: "20px",
                      border: "2px solid #cfc5b4",
                      position: "relative",
                    }}
                  >
                    {/* Encabezado del Directorio y Zona Verde Superior */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "16px",
                        marginBottom: "18px",
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                          <span
                            style={{
                              backgroundColor: "#1e293b",
                              color: "#ffffff",
                              fontSize: "10px",
                              fontWeight: 800,
                              padding: "2px 8px",
                              borderRadius: "4px",
                              letterSpacing: "1px",
                            }}
                          >
                            HOSPITAL MAP
                          </span>
                          <span style={{ fontSize: "11px", fontWeight: 700, color: "#57534e" }}>
                            NIVEL 1 · PISO PRINCIPAL
                          </span>
                        </div>
                        <h4
                          style={{
                            fontSize: "18px",
                            fontWeight: 900,
                            color: "#292524",
                            margin: 0,
                            letterSpacing: "-0.3px",
                          }}
                        >
                          Directorio de Consultorios y Pabellones
                        </h4>
                        <span style={{ fontSize: "12px", color: "#78716c" }}>
                          Corredor central con acceso directo a consultorios médicos
                        </span>
                      </div>

                      {/* Zona Verde (Estacionamiento Norte en la foto) */}
                      <div
                        style={{
                          backgroundColor: "#5fb82b",
                          borderRadius: "14px",
                          padding: "10px 16px",
                          color: "#ffffff",
                          boxShadow: "0 4px 12px rgba(95, 184, 43, 0.35)",
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          minWidth: "210px",
                        }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "50%",
                            backgroundColor: "#ffffff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#5fb82b",
                          }}
                        >
                          <DirectionsCarRoundedIcon fontSize="small" />
                        </div>
                        <div>
                          <span style={{ fontSize: "15px", fontWeight: 900, letterSpacing: "0.5px", display: "block" }}>
                            Verde
                          </span>
                          <span style={{ fontSize: "10px", opacity: 0.95, fontWeight: 600 }}>
                            Estacionamiento General
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Camino del Jardín (Conector amarillo entre Verde y Centro) */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        marginBottom: "16px",
                      }}
                    >
                      <div
                        style={{
                          backgroundColor: "#fde047",
                          color: "#854d0e",
                          fontSize: "10px",
                          fontWeight: 800,
                          padding: "3px 12px",
                          borderRadius: "4px",
                          letterSpacing: "0.5px",
                          boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
                        }}
                      >
                        ━━━ Camino del Jardín / Acceso Norte ━━━
                      </div>
                    </div>

                    {/* CUERPO CENTRAL: PABELLONES MÉDICOS + ZONA AMARILLA LATERAL */}
                    <div className="hospital-map-body">
                      {/* SECTOR DE CONSULTORIOS Y CORREDOR CENTRAL */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                        {/* ALA NORTE */}
                        <div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              marginBottom: "10px",
                              paddingLeft: "6px",
                            }}
                          >
                            <span
                              style={{
                                width: 10,
                                height: 10,
                                backgroundColor: "#0284c7",
                                borderRadius: "2px",
                                display: "inline-block",
                              }}
                            />
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 800,
                                color: "#44403c",
                                letterSpacing: "0.5px",
                              }}
                            >
                              PABELLÓN NORTE · CONSULTAS Y ESPECIALIDADES
                            </span>
                          </div>

                          {consultoriosNorte.length === 0 ? (
                            <div
                              style={{
                                backgroundColor: "rgba(255,255,255,0.6)",
                                border: "1px dashed #cbd5e1",
                                borderRadius: "12px",
                                padding: "20px",
                                textAlign: "center",
                                color: "#94a3b8",
                                fontSize: "12px",
                              }}
                            >
                              Sin consultorios en este sector
                            </div>
                          ) : (
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                                gap: "14px",
                              }}
                            >
                              {consultoriosNorte.map((c) => renderConsultorioRoom(c, "bottom"))}
                            </div>
                          )}
                        </div>

                        {/* VESTÍBULO PRINCIPAL / CORREDOR CENTRAL (Hall blanco como en la foto) */}
                        <div
                          style={{
                            backgroundColor: "#ffffff",
                            border: "2px solid #cbd5e1",
                            borderRadius: "14px",
                            padding: "12px 18px",
                            boxShadow: "0 4px 14px rgba(0,0,0,0.06)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "12px",
                            flexWrap: "wrap",
                            position: "relative",
                          }}
                        >
                          {/* Marcador Valet / Acceso Central */}
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <div
                              style={{
                                width: "26px",
                                height: "26px",
                                borderRadius: "50%",
                                backgroundColor: "#dc2626",
                                color: "#ffffff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 900,
                                fontSize: "12px",
                                boxShadow: "0 2px 6px rgba(220,38,38,0.3)",
                              }}
                              title="Valet / Acceso Principal"
                            >
                              V
                            </div>
                            <div>
                              <span
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 900,
                                  color: "#1e293b",
                                  letterSpacing: "0.8px",
                                  display: "block",
                                }}
                              >
                                VESTÍBULO PRINCIPAL
                              </span>
                              <span style={{ fontSize: "9px", color: "#64748b", fontWeight: 700 }}>
                                CORREDOR CENTRAL · DISTRIBUIDOR CLÍNICO
                              </span>
                            </div>
                          </div>

                          {/* Ascensores y servicios en el pasillo central */}
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                            {/* Ascensor Turquesa con Estrella */}
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                backgroundColor: "#06b6d4",
                                color: "#ffffff",
                                fontSize: "10px",
                                fontWeight: 800,
                                padding: "4px 10px",
                                borderRadius: "16px",
                                boxShadow: "0 2px 6px rgba(6,182,212,0.3)",
                              }}
                            >
                              <ElevatorRoundedIcon style={{ fontSize: "14px" }} />
                              <span>ASCENSOR ★</span>
                            </div>

                            {/* Ascensor Magenta con Triángulo */}
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                backgroundColor: "#db2777",
                                color: "#ffffff",
                                fontSize: "10px",
                                fontWeight: 800,
                                padding: "4px 10px",
                                borderRadius: "16px",
                                boxShadow: "0 2px 6px rgba(219,39,119,0.3)",
                              }}
                            >
                              <ElevatorRoundedIcon style={{ fontSize: "14px" }} />
                              <span>ASCENSOR ▲</span>
                            </div>

                            {/* Inscripción y Caja */}
                            <div
                              style={{
                                backgroundColor: "#f8fafc",
                                border: "1px solid #e2e8f0",
                                color: "#475569",
                                fontSize: "10px",
                                fontWeight: 700,
                                padding: "4px 8px",
                                borderRadius: "8px",
                              }}
                            >
                              Módulo de Información
                            </div>
                          </div>
                        </div>

                        {/* ALA SUR */}
                        <div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              marginBottom: "10px",
                              paddingLeft: "6px",
                            }}
                          >
                            <span
                              style={{
                                width: 10,
                                height: 10,
                                backgroundColor: "#6366f1",
                                borderRadius: "2px",
                                display: "inline-block",
                              }}
                            />
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 800,
                                color: "#44403c",
                                letterSpacing: "0.5px",
                              }}
                            >
                              PABELLÓN SUR · CONSULTORIOS GENERALES
                            </span>
                          </div>

                          {consultoriosSur.length === 0 ? (
                            <div
                              style={{
                                backgroundColor: "rgba(255,255,255,0.6)",
                                border: "1px dashed #cbd5e1",
                                borderRadius: "12px",
                                padding: "20px",
                                textAlign: "center",
                                color: "#94a3b8",
                                fontSize: "12px",
                              }}
                            >
                              {consultoriosNorte.length === 0
                                ? "No se encontraron consultorios registrados."
                                : "Todos los consultorios ubicados en Pabellón Norte."}
                            </div>
                          ) : (
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                                gap: "14px",
                              }}
                            >
                              {consultoriosSur.map((c) => renderConsultorioRoom(c, "top"))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* ZONA AMARILLA (COLUMNA DERECHA, IDÉNTICA A LA FOTO) */}
                      <div
                        style={{
                          backgroundColor: "#f6b51e",
                          borderRadius: "16px",
                          padding: "18px 14px",
                          color: "#713f12",
                          boxShadow: "0 6px 18px rgba(246, 181, 30, 0.35)",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          border: "2px solid #eab308",
                        }}
                      >
                        <div>
                          <div
                            style={{
                              width: "44px",
                              height: "44px",
                              borderRadius: "50%",
                              backgroundColor: "#ffffff",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#d97706",
                              margin: "0 auto 12px auto",
                              boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                            }}
                          >
                            <DirectionsCarRoundedIcon fontSize="medium" />
                          </div>

                          <h5
                            style={{
                              fontSize: "18px",
                              fontWeight: 900,
                              textAlign: "center",
                              margin: "0 0 6px 0",
                              color: "#78350f",
                              letterSpacing: "0.5px",
                            }}
                          >
                            Amarillo
                          </h5>

                          <div
                            style={{
                              backgroundColor: "rgba(255,255,255,0.85)",
                              borderRadius: "10px",
                              padding: "10px",
                              marginBottom: "10px",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 900,
                                color: "#b45309",
                                display: "block",
                                textTransform: "uppercase",
                                marginBottom: "4px",
                              }}
                            >
                              EMERGENCIA
                            </span>
                            <p
                              style={{
                                margin: 0,
                                fontSize: "11px",
                                fontWeight: 700,
                                lineHeight: 1.3,
                                color: "#451a03",
                              }}
                            >
                              Estacionamiento en el primer piso
                            </p>
                          </div>

                          <div
                            style={{
                              backgroundColor: "rgba(255,255,255,0.75)",
                              borderRadius: "10px",
                              padding: "10px",
                            }}
                          >
                            <p
                              style={{
                                margin: 0,
                                fontSize: "10px",
                                fontWeight: 700,
                                lineHeight: 1.3,
                                color: "#451a03",
                              }}
                            >
                              Torre Quirúrgica y Consultas de Urgencias 24h
                            </p>
                          </div>
                        </div>

                        <div
                          style={{
                            marginTop: "16px",
                            paddingTop: "12px",
                            borderTop: "1px dashed rgba(113, 63, 18, 0.3)",
                            textAlign: "center",
                          }}
                        >
                          <span
                            style={{
                              backgroundColor: "#78350f",
                              color: "#fef3c7",
                              fontSize: "10px",
                              fontWeight: 800,
                              padding: "3px 8px",
                              borderRadius: "6px",
                            }}
                          >
                            ACCESO 3
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* ZONAS INFERIORES: AZUL (PEDIÁTRICA) Y ROJA (BAJADAS DE EMERGENCIA) */}
                    <div
                      style={{
                        marginTop: "20px",
                        paddingTop: "16px",
                        borderTop: "2px dashed #cfc5b4",
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                        gap: "16px",
                      }}
                    >
                      {/* Zona Azul: Centro de Atención Pediátrica */}
                      <div
                        style={{
                          backgroundColor: "#0094e8",
                          borderRadius: "14px",
                          padding: "14px 16px",
                          color: "#ffffff",
                          boxShadow: "0 4px 14px rgba(0, 148, 232, 0.35)",
                          display: "flex",
                          alignItems: "center",
                          gap: "14px",
                        }}
                      >
                        <div
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "50%",
                            backgroundColor: "#ffffff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#0094e8",
                            flexShrink: 0,
                          }}
                        >
                          <DirectionsCarRoundedIcon fontSize="small" />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span style={{ fontSize: "16px", fontWeight: 900, letterSpacing: "0.5px" }}>Azul</span>
                            <span
                              style={{
                                backgroundColor: "rgba(255,255,255,0.25)",
                                fontSize: "9px",
                                fontWeight: 800,
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              ACCESO 4
                            </span>
                          </div>
                          <span style={{ fontSize: "11px", fontWeight: 800, display: "block", marginTop: "2px" }}>
                            CENTRO DE ATENCIÓN PEDIÁTRICA
                          </span>
                          <span style={{ fontSize: "10px", opacity: 0.9 }}>
                            Pediatric Care Center & Guardería
                          </span>
                        </div>
                      </div>

                      {/* Zona de Bajadas para Emergencia (Rojo con Cruz Médica) */}
                      <div
                        style={{
                          backgroundColor: "#dc2626",
                          borderRadius: "14px",
                          padding: "14px 16px",
                          color: "#ffffff",
                          boxShadow: "0 4px 14px rgba(220, 38, 38, 0.35)",
                          display: "flex",
                          alignItems: "center",
                          gap: "14px",
                        }}
                      >
                        <div
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "50%",
                            backgroundColor: "#ffffff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#dc2626",
                            flexShrink: 0,
                          }}
                        >
                          <LocalHospitalRoundedIcon fontSize="small" />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span style={{ fontSize: "13px", fontWeight: 900, letterSpacing: "0.5px" }}>
                              ZONA DE BAJADAS
                            </span>
                            <span
                              style={{
                                backgroundColor: "#ffffff",
                                color: "#dc2626",
                                fontSize: "9px",
                                fontWeight: 900,
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              URGENCIAS
                            </span>
                          </div>
                          <span style={{ fontSize: "11px", fontWeight: 700, display: "block", marginTop: "2px" }}>
                            Acceso Prioritario de Ambulancias y Trauma
                          </span>
                          <span style={{ fontSize: "10px", opacity: 0.9 }}>
                            Conexión directa con Torre Quirúrgica
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Franja inferior de carretera perimetral */}
                  <div
                    style={{
                      marginTop: "14px",
                      paddingTop: "10px",
                      borderTop: "2px dashed rgba(255,255,255,0.4)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      color: "#94a3b8",
                      fontSize: "10px",
                      fontWeight: 700,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          width: 28,
                          height: 10,
                          backgroundImage:
                            "repeating-linear-gradient(90deg, #ffffff 0, #ffffff 4px, transparent 4px, transparent 8px)",
                          borderRadius: "2px",
                        }}
                      />
                      <span>PASO PEATONAL CLÍNICO</span>
                    </div>

                    <span>RUTA PERIMETRAL · CLÍNICA Y FARMACIA CLINICONNECT</span>
                  </div>
                </div>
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
    </div>
  );
}
