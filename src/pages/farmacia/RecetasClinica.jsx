import { useEffect, useState } from "react";
import axios from "axios";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Pagination,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import PendingActionsRoundedIcon from "@mui/icons-material/PendingActionsRounded";
import TaskAltRoundedIcon from "@mui/icons-material/TaskAltRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import Sidebar from "../../components/farmacia/Sidebar";
import Topbar from "../../components/farmacia/Topbar";
import { getClinicaId } from "./personal/Personalutils";
import "./dashboardFarmacia.css";

const API_URL = import.meta.env.VITE_API_URL;
const INITIAL_STATS = { total: 0, pendientes: 0, entregadas: 0 };

const MEDICAMENTO_VACIO = {
  medicamento_id: "",
  cantidad: 1,
  dosis: "",
  frecuencia: "",
  duracion: "",
  instrucciones: "",
};
const FORM_INICIAL = { paciente_id: "", doctor_id: "", medicamentos: [{ ...MEDICAMENTO_VACIO }] };

const errorMessage = (error) =>
  error?.response?.data?.message || error?.message || "Ocurrió un error al cargar las recetas.";

// Para errores 422 de Laravel: junta el mensaje con el primer error de cada campo
const errorValidacion = (error) => {
  const errores = error?.response?.data?.errors;
  if (!errores) return errorMessage(error);
  const detalle = Object.values(errores).map((lista) => lista[0]).join(" · ");
  return `${errorMessage(error)} ${detalle}`;
};

const fechaCompleta = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("es-MX", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const valor = (value) => (value === null || value === undefined || value === "" ? "—" : value);

export default function RecetasClinica() {
  const clinicaId = getClinicaId();
  const [recetas, setRecetas] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState("");
  const [statsError, setStatsError] = useState("");
  const [filtros, setFiltros] = useState({ buscar: "", estado: "", desde: "", hasta: "" });
  const [busqueda, setBusqueda] = useState({ buscar: "", estado: "", desde: "", hasta: "" });
  const [recetaSeleccionada, setRecetaSeleccionada] = useState(null);
  const [copiado, setCopiado] = useState(false);
  const [copyError, setCopyError] = useState("");

  // ---- Nueva receta (local + API) ----
  const [recarga, setRecarga] = useState(0);
  const [nuevaAbierta, setNuevaAbierta] = useState(false);
  const [catalogos, setCatalogos] = useState({ pacientes: [], doctores: [], medicamentos: [] });
  const [catalogosLoading, setCatalogosLoading] = useState(false);
  const [form, setForm] = useState(FORM_INICIAL);
  const [formError, setFormError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [reintentando, setReintentando] = useState(false);
  const [enviandoId, setEnviandoId] = useState(null);

  useEffect(() => {
    if (!clinicaId) {
      setLoading(false);
      setStatsLoading(false);
      return undefined;
    }

    let active = true;
    const cargarRecetas = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await axios.get(`${API_URL}/recetas/clinica`, {
          params: {
            page,
            per_page: 10,
            clinica_id: clinicaId,
            estado: busqueda.estado || undefined,
            buscar: busqueda.buscar || undefined,
            desde: busqueda.desde || undefined,
            hasta: busqueda.hasta || undefined,
          },
        });
        if (!active) return;
        setRecetas(Array.isArray(data?.data) ? data.data : []);
        setPage(Number(data?.current_page) || page);
        setTotalPages(Number(data?.last_page) || 1);
        setTotal(Number(data?.total) || 0);
      } catch (requestError) {
        if (active) {
          setError(errorMessage(requestError));
          setRecetas([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    cargarRecetas();
    return () => {
      active = false;
    };
  }, [clinicaId, page, busqueda, recarga]);

  useEffect(() => {
    if (!clinicaId) return undefined;

    let active = true;
    const cargarStats = async () => {
      setStatsLoading(true);
      setStatsError("");
      try {
        const { data } = await axios.get(`${API_URL}/recetas/clinica/stats`, {
          params: { clinica_id: clinicaId },
        });
        if (active) setStats({ ...INITIAL_STATS, ...data });
      } catch (requestError) {
        if (active) setStatsError(errorMessage(requestError));
      } finally {
        if (active) setStatsLoading(false);
      }
    };

    cargarStats();
    return () => {
      active = false;
    };
  }, [clinicaId, recarga]);

  const cambiarFiltro = (event) => {
    const { name, value } = event.target;
    setFiltros((current) => ({ ...current, [name]: value }));
  };

  const buscarRecetas = (event) => {
    event.preventDefault();
    setPage(1);
    setBusqueda({ ...filtros });
  };

  const copiarJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(recetaSeleccionada, null, 2));
      setCopiado(true);
      setCopyError("");
      window.setTimeout(() => setCopiado(false), 2000);
    } catch (copyFailure) {
      setCopyError(`No se pudo copiar el JSON: ${copyFailure.message || "permiso del navegador denegado."}`);
    }
  };

  // ---------- Nueva receta ----------
  const abrirNueva = async () => {
    setForm(FORM_INICIAL);
    setFormError("");
    setNuevaAbierta(true);
    setCatalogosLoading(true);
    try {
      const { data } = await axios.get(`${API_URL}/recetas/clinica/catalogos`, {
        params: { clinica_id: clinicaId },
      });
      setCatalogos({
        pacientes: data?.pacientes || [],
        doctores: data?.doctores || [],
        medicamentos: data?.medicamentos || [],
      });
    } catch (requestError) {
      setFormError(`No se pudieron cargar las listas: ${errorMessage(requestError)}`);
    } finally {
      setCatalogosLoading(false);
    }
  };

  const cambiarCampo = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const cambiarMedicamento = (index, campo, value) => {
    setForm((current) => ({
      ...current,
      medicamentos: current.medicamentos.map((item, i) => (i === index ? { ...item, [campo]: value } : item)),
    }));
  };

  const agregarMedicamento = () =>
    setForm((current) => ({ ...current, medicamentos: [...current.medicamentos, { ...MEDICAMENTO_VACIO }] }));

  const quitarMedicamento = (index) =>
    setForm((current) => ({
      ...current,
      medicamentos: current.medicamentos.filter((_item, i) => i !== index),
    }));

  const enviarReceta = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!form.paciente_id || !form.doctor_id) {
      setFormError("Selecciona el paciente y el doctor.");
      return;
    }
    if (form.medicamentos.length === 0) {
      setFormError("Agrega al menos un medicamento.");
      return;
    }
    if (form.medicamentos.some((m) => !m.medicamento_id || Number(m.cantidad) < 1)) {
      setFormError("Cada medicamento necesita seleccionarse y tener una cantidad de 1 o más.");
      return;
    }

    setEnviando(true);
    try {
      const { data } = await axios.post(`${API_URL}/recetas/clinica`, {
        paciente_id: Number(form.paciente_id),
        doctor_id: Number(form.doctor_id),
        medicamentos: form.medicamentos.map((m) => ({
          ...m,
          medicamento_id: Number(m.medicamento_id),
          cantidad: Number(m.cantidad),
        })),
      });
      setNuevaAbierta(false);
      setResultado(data);
      setPage(1);
      setRecarga((n) => n + 1);
    } catch (requestError) {
      setFormError(errorValidacion(requestError));
    } finally {
      setEnviando(false);
    }
  };

  // Enviar a la API externa una receta que YA existe en la tabla (para probar)
  const enviarExistente = async (receta) => {
    setEnviandoId(receta.id);
    try {
      const { data } = await axios.post(`${API_URL}/recetas/${receta.id}/reenviar-externo`);
      setResultado({ soloEnvio: true, local: { ok: true, receta }, externo: data.externo });
    } catch (requestError) {
      setResultado({
        soloEnvio: true,
        local: { ok: true, receta },
        externo: { ok: false, status: null, error: errorMessage(requestError) },
      });
    } finally {
      setEnviandoId(null);
    }
  };

  const reintentarExterno = async () => {
    const id = resultado?.local?.receta?.id;
    if (!id) return;
    setReintentando(true);
    try {
      const { data } = await axios.post(`${API_URL}/recetas/${id}/reenviar-externo`);
      setResultado((current) => ({ ...current, externo: data.externo }));
    } catch (requestError) {
      setResultado((current) => ({
        ...current,
        externo: { ok: false, status: null, error: errorMessage(requestError) },
      }));
    } finally {
      setReintentando(false);
    }
  };

  const estadisticas = [
    { titulo: "Total", valor: stats.total, color: "blue", icono: <ReceiptLongRoundedIcon /> },
    { titulo: "Pendientes", valor: stats.pendientes, color: "amber", icono: <PendingActionsRoundedIcon /> },
    { titulo: "Entregadas", valor: stats.entregadas, color: "green", icono: <TaskAltRoundedIcon /> },
  ];

  const externo = resultado?.externo;

  return (
    <div className="home-layout">
      <Sidebar />
      <div className="home-content-modern">
        <Topbar />
        <main className="dashboard-container">
          <header className="dashboard-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div>
              <div className="dash-badge">
                <ReceiptLongRoundedIcon fontSize="small" />
                <span>Módulo de Recetas</span>
              </div>
              <h1 className="main-title">Recetas de la Clínica</h1>
            </div>
            <Button
              variant="contained"
              startIcon={<SendRoundedIcon />}
              onClick={abrirNueva}
              disabled={!clinicaId}
            >
              Nueva receta (local + API)
            </Button>
          </header>

          {!clinicaId && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              No se encontró la clínica de tu sesión. Cierra sesión e inicia de nuevo con una cuenta de clínica.
            </Alert>
          )}
          {statsError && <Alert severity="error" sx={{ mb: 2 }}>{statsError}</Alert>}
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <section className="stats-grid">
            {estadisticas.map((stat) => (
              <div className={`stat-card-modern ${stat.color}`} key={stat.titulo}>
                <div className="stat-icon-wrapper">{stat.icono}</div>
                <div className="stat-data">
                  <small>{stat.titulo}</small>
                  <h3>{statsLoading ? "…" : stat.valor}</h3>
                </div>
              </div>
            ))}
          </section>

          <Paper elevation={0} className="card-modern" sx={{ p: 3, borderRadius: 4 }}>
            <Box
              component="form"
              onSubmit={buscarRecetas}
              sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2, mb: 3 }}
            >
              <TextField
                label="Folio o paciente"
                name="buscar"
                value={filtros.buscar}
                onChange={cambiarFiltro}
                size="small"
                sx={{ flex: "1 1 220px" }}
              />
              <TextField
                select
                label="Estado"
                name="estado"
                value={filtros.estado}
                onChange={cambiarFiltro}
                size="small"
                sx={{ flex: "1 1 150px" }}
                SelectProps={{ native: true }}
              >
                <option value="">Todas</option>
                <option value="pendiente">Pendiente</option>
                <option value="entregada">Entregada</option>
              </TextField>
              <TextField
                label="Desde"
                name="desde"
                type="date"
                value={filtros.desde}
                onChange={cambiarFiltro}
                size="small"
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="Hasta"
                name="hasta"
                type="date"
                value={filtros.hasta}
                onChange={cambiarFiltro}
                size="small"
                InputLabelProps={{ shrink: true }}
              />
              <Button type="submit" variant="contained">Buscar</Button>
            </Box>

            <div className="card-header-flex">
              <h2 className="chart-title">Listado de recetas</h2>
              <span className="count-tag">{total} registros</span>
            </div>

            <TableContainer sx={{ borderRadius: 3, border: "1px solid #f1f5f9" }}>
              <Table size="small" sx={{ minWidth: 1150 }}>
                <TableHead sx={{ bgcolor: "#f8fafc" }}>
                  <TableRow>
                    {["Folio", "Fecha", "Paciente", "Doctor", "Especialidad", "Estado", "Medicamentos", "Acciones"].map((heading) => (
                      <TableCell key={heading} sx={{ fontWeight: 700, color: "#475569" }}>{heading}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 5 }}>
                        <CircularProgress size={26} />
                        <Typography sx={{ mt: 1 }} color="text.secondary">Cargando recetas…</Typography>
                      </TableCell>
                    </TableRow>
                  ) : error ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 5 }}>No fue posible cargar las recetas.</TableCell>
                    </TableRow>
                  ) : recetas.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 5 }}>No hay recetas que coincidan con los filtros.</TableCell>
                    </TableRow>
                  ) : recetas.map((receta) => (
                    <TableRow key={receta.id} hover>
                      <TableCell>{valor(receta.folio)}</TableCell>
                      <TableCell>{fechaCompleta(receta.creado_en)}</TableCell>
                      <TableCell>{valor(receta.paciente?.usuario?.nombre)}</TableCell>
                      <TableCell>{valor(receta.doctor?.usuario?.nombre)}</TableCell>
                      <TableCell>{valor(receta.doctor?.especialidad?.nombre)}</TableCell>
                      <TableCell>
                        <Chip
                          label={valor(receta.estado)}
                          color={receta.estado === "pendiente" ? "warning" : receta.estado === "entregada" ? "success" : "default"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1, minWidth: 210 }}>
                          {(receta.detalles || []).length === 0 ? "—" : receta.detalles.map((detalle) => (
                            <Box key={detalle.id} sx={{ fontSize: "0.8rem" }}>
                              <strong>{valor(detalle.medicamento?.nombre)}</strong>
                              <Typography variant="caption" display="block">
                                Código: {valor(detalle.medicamento?.codigo_interno)} · Cantidad: {valor(detalle.cantidad)}
                              </Typography>
                              <Typography variant="caption" display="block">
                                Dosis: {valor(detalle.dosis)} · Frecuencia: {valor(detalle.frecuencia)} · Duración: {valor(detalle.duracion)}
                              </Typography>
                            </Box>
                          ))}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, alignItems: "flex-start" }}>
                          <Button
                            size="small"
                            startIcon={<VisibilityRoundedIcon />}
                            onClick={() => {
                              setRecetaSeleccionada(receta);
                              setCopiado(false);
                              setCopyError("");
                            }}
                          >
                            Ver detalle
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={
                              enviandoId === receta.id
                                ? <CircularProgress size={14} />
                                : <SendRoundedIcon />
                            }
                            onClick={() => enviarExistente(receta)}
                            disabled={enviandoId !== null}
                          >
                            {enviandoId === receta.id ? "Enviando…" : "Enviar a API"}
                          </Button>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, mt: 3 }}>
              <Typography variant="body2" color="text.secondary">{total} registros en total</Typography>
              <Pagination
                count={totalPages}
                page={page}
                onChange={(_event, value) => setPage(value)}
                color="primary"
                shape="rounded"
              />
            </Box>
          </Paper>
        </main>
      </div>

      {/* ============ DIALOG: NUEVA RECETA ============ */}
      <Dialog open={nuevaAbierta} onClose={() => !enviando && setNuevaAbierta(false)} fullWidth maxWidth="md">
        <Box component="form" onSubmit={enviarReceta}>
          <DialogTitle>Nueva receta</DialogTitle>
          <DialogContent dividers>
            {catalogosLoading ? (
              <Box sx={{ textAlign: "center", py: 4 }}><CircularProgress size={28} /></Box>
            ) : (
              <Box sx={{ display: "grid", gap: 2 }}>
                {formError && <Alert severity="error">{formError}</Alert>}
                {catalogos.doctores.length === 0 && (
                  <Alert severity="warning">No hay doctores registrados en esta clínica.</Alert>
                )}

                <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
                  <TextField
                    select
                    required
                    label="Paciente"
                    name="paciente_id"
                    value={form.paciente_id}
                    onChange={cambiarCampo}
                    size="small"
                    sx={{ flex: "1 1 260px" }}
                    SelectProps={{ native: true }}
                    InputLabelProps={{ shrink: true }}
                  >
                    <option value="">Selecciona…</option>
                    {catalogos.pacientes.map((p) => (
                      <option key={p.id} value={p.id}>{p.nombre}</option>
                    ))}
                  </TextField>
                  <TextField
                    select
                    required
                    label="Doctor"
                    name="doctor_id"
                    value={form.doctor_id}
                    onChange={cambiarCampo}
                    size="small"
                    sx={{ flex: "1 1 260px" }}
                    SelectProps={{ native: true }}
                    InputLabelProps={{ shrink: true }}
                  >
                    <option value="">Selecciona…</option>
                    {catalogos.doctores.map((d) => (
                      <option key={d.id} value={d.id}>{d.nombre}</option>
                    ))}
                  </TextField>
                </Box>

                <Divider />
                <Typography variant="subtitle1" fontWeight={700}>Medicamentos</Typography>

                {form.medicamentos.map((item, index) => (
                  <Paper key={index} variant="outlined" sx={{ p: 2, display: "grid", gap: 2 }}>
                    <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center" }}>
                      <TextField
                        select
                        required
                        label="Medicamento"
                        value={item.medicamento_id}
                        onChange={(e) => cambiarMedicamento(index, "medicamento_id", e.target.value)}
                        size="small"
                        sx={{ flex: "2 1 260px" }}
                        SelectProps={{ native: true }}
                        InputLabelProps={{ shrink: true }}
                      >
                        <option value="">Selecciona…</option>
                        {catalogos.medicamentos.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.codigo_interno ? `${m.codigo_interno} · ` : ""}{m.nombre}
                          </option>
                        ))}
                      </TextField>
                      <TextField
                        required
                        label="Cantidad"
                        type="number"
                        inputProps={{ min: 1 }}
                        value={item.cantidad}
                        onChange={(e) => cambiarMedicamento(index, "cantidad", e.target.value)}
                        size="small"
                        sx={{ flex: "0 1 110px" }}
                      />
                      <IconButton
                        aria-label="Quitar medicamento"
                        color="error"
                        disabled={form.medicamentos.length === 1}
                        onClick={() => quitarMedicamento(index)}
                      >
                        <DeleteOutlineRoundedIcon />
                      </IconButton>
                    </Box>
                    <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
                      <TextField
                        label="Dosis"
                        value={item.dosis}
                        onChange={(e) => cambiarMedicamento(index, "dosis", e.target.value)}
                        size="small"
                        sx={{ flex: "1 1 150px" }}
                      />
                      <TextField
                        label="Frecuencia"
                        value={item.frecuencia}
                        onChange={(e) => cambiarMedicamento(index, "frecuencia", e.target.value)}
                        size="small"
                        sx={{ flex: "1 1 150px" }}
                      />
                      <TextField
                        label="Duración"
                        value={item.duracion}
                        onChange={(e) => cambiarMedicamento(index, "duracion", e.target.value)}
                        size="small"
                        sx={{ flex: "1 1 150px" }}
                      />
                    </Box>
                    <TextField
                      label="Instrucciones"
                      value={item.instrucciones}
                      onChange={(e) => cambiarMedicamento(index, "instrucciones", e.target.value)}
                      size="small"
                      multiline
                      minRows={2}
                    />
                  </Paper>
                ))}

                <Box>
                  <Button startIcon={<AddRoundedIcon />} onClick={agregarMedicamento}>
                    Agregar otro medicamento
                  </Button>
                </Box>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setNuevaAbierta(false)} disabled={enviando}>Cancelar</Button>
            <Button
              type="submit"
              variant="contained"
              startIcon={enviando ? <CircularProgress size={16} color="inherit" /> : <SendRoundedIcon />}
              disabled={enviando || catalogosLoading}
            >
              {enviando ? "Enviando…" : "Guardar y enviar"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* ============ DIALOG: RESULTADO DEL ENVÍO ============ */}
      <Dialog open={Boolean(resultado)} onClose={() => setResultado(null)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>Resultado del envío</span>
          <IconButton aria-label="Cerrar resultado" onClick={() => setResultado(null)}>
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {resultado && (
            <Box sx={{ display: "grid", gap: 2 }}>
              <Alert severity={resultado.soloEnvio ? "info" : "success"}>
                {resultado.soloEnvio
                  ? <>Receta <strong>{valor(resultado.local?.receta?.folio)}</strong> (ya estaba guardada en local).</>
                  : <>Guardada en local con folio <strong>{valor(resultado.local?.receta?.folio)}</strong>.</>}
              </Alert>

              {externo?.ok ? (
                <Alert severity="success">Enviada a la API externa (HTTP {externo.status}).</Alert>
              ) : (
                <Alert severity="warning">
                  No se pudo enviar a la API externa
                  {externo?.status ? ` (HTTP ${externo.status})` : ""}. La receta sigue guardada en local.
                  {externo?.error ? ` ${externo.error}` : ""}
                </Alert>
              )}

              {externo?.body !== undefined && externo?.body !== null && (
                <>
                  <Typography variant="subtitle2">Respuesta de la API externa</Typography>
                  <Box
                    component="pre"
                    sx={{
                      maxHeight: 260,
                      overflow: "auto",
                      p: 2,
                      m: 0,
                      borderRadius: 2,
                      bgcolor: "#0f172a",
                      color: "#e2e8f0",
                      fontSize: "0.75rem",
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {typeof externo.body === "string" ? externo.body : JSON.stringify(externo.body, null, 2)}
                  </Box>
                </>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          {externo && !externo.ok && (
            <Button
              startIcon={reintentando ? <CircularProgress size={16} /> : <ReplayRoundedIcon />}
              onClick={reintentarExterno}
              disabled={reintentando}
            >
              Reintentar envío a la API externa
            </Button>
          )}
          <Button variant="contained" onClick={() => setResultado(null)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {/* ============ DIALOG: DETALLE ============ */}
      <Dialog
        open={Boolean(recetaSeleccionada)}
        onClose={() => setRecetaSeleccionada(null)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
          <span>Detalle de receta {valor(recetaSeleccionada?.folio)}</span>
          <IconButton aria-label="Cerrar detalle" onClick={() => setRecetaSeleccionada(null)}>
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {recetaSeleccionada && (
            <Box sx={{ display: "grid", gap: 2 }}>
              <Typography><strong>ID:</strong> {valor(recetaSeleccionada.id)}</Typography>
              <Typography><strong>Folio:</strong> {valor(recetaSeleccionada.folio)}</Typography>
              <Typography><strong>Consulta:</strong> {valor(recetaSeleccionada.consulta_id)}</Typography>
              <Typography><strong>ID doctor:</strong> {valor(recetaSeleccionada.doctor_id)}</Typography>
              <Typography><strong>ID paciente:</strong> {valor(recetaSeleccionada.paciente_id)}</Typography>
              <Typography><strong>ID farmacia:</strong> {valor(recetaSeleccionada.farmacia_id)}</Typography>
              <Typography><strong>ID del doctor:</strong> {valor(recetaSeleccionada.doctor?.id)}</Typography>
              <Typography><strong>Doctor:</strong> {valor(recetaSeleccionada.doctor?.usuario?.nombre)}</Typography>
              <Typography><strong>ID de especialidad:</strong> {valor(recetaSeleccionada.doctor?.especialidad?.id)}</Typography>
              <Typography><strong>Especialidad:</strong> {valor(recetaSeleccionada.doctor?.especialidad?.nombre)}</Typography>
              <Typography><strong>ID del paciente:</strong> {valor(recetaSeleccionada.paciente?.id)}</Typography>
              <Typography><strong>Paciente:</strong> {valor(recetaSeleccionada.paciente?.usuario?.nombre)}</Typography>
              <Typography><strong>Correo:</strong> {valor(recetaSeleccionada.paciente?.usuario?.correo)}</Typography>
              <Typography><strong>Teléfono:</strong> {valor(recetaSeleccionada.paciente?.usuario?.telefono)}</Typography>
              <Typography><strong>Estado:</strong> {valor(recetaSeleccionada.estado)}</Typography>
              <Typography><strong>Creada:</strong> {fechaCompleta(recetaSeleccionada.creado_en)}</Typography>

              <Divider />
              <Typography variant="h6">Medicamentos</Typography>
              {(recetaSeleccionada.detalles || []).length === 0 ? (
                <Typography color="text.secondary">—</Typography>
              ) : recetaSeleccionada.detalles.map((detalle) => (
                <Paper key={detalle.id} variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="body2"><strong>ID del detalle:</strong> {valor(detalle.id)}</Typography>
                  <Typography variant="subtitle1" fontWeight={700}>{valor(detalle.medicamento?.nombre)}</Typography>
                  <Typography variant="body2"><strong>ID medicamento:</strong> {valor(detalle.medicamento_id)}</Typography>
                  <Typography variant="body2"><strong>ID del catálogo:</strong> {valor(detalle.medicamento?.id)}</Typography>
                  <Typography variant="body2"><strong>Código interno:</strong> {valor(detalle.medicamento?.codigo_interno)}</Typography>
                  <Typography variant="body2"><strong>Cantidad:</strong> {valor(detalle.cantidad)}</Typography>
                  <Typography variant="body2"><strong>Sustancia activa:</strong> {valor(detalle.medicamento?.sustancia_activa)}</Typography>
                  <Typography variant="body2"><strong>Concentración:</strong> {valor(detalle.medicamento?.concentracion)}</Typography>
                  <Typography variant="body2"><strong>Unidad:</strong> {valor(detalle.medicamento?.unidad)}</Typography>
                  <Typography variant="body2"><strong>Presentación:</strong> {valor(detalle.medicamento?.presentacion)}</Typography>
                  <Typography variant="body2"><strong>Dosis:</strong> {valor(detalle.dosis)}</Typography>
                  <Typography variant="body2"><strong>Frecuencia:</strong> {valor(detalle.frecuencia)}</Typography>
                  <Typography variant="body2"><strong>Duración:</strong> {valor(detalle.duracion)}</Typography>
                  <Typography variant="body2"><strong>Instrucciones:</strong> {valor(detalle.instrucciones)}</Typography>
                </Paper>
              ))}

              <Divider />
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
                <Typography variant="h6">JSON de la respuesta</Typography>
                <Button startIcon={<ContentCopyRoundedIcon />} onClick={copiarJson}>
                  {copiado ? "Copiado" : "Copiar"}
                </Button>
              </Box>
              {copyError && <Alert severity="error">{copyError}</Alert>}
              <Box
                component="pre"
                sx={{
                  maxHeight: 360,
                  overflow: "auto",
                  p: 2,
                  m: 0,
                  borderRadius: 2,
                  bgcolor: "#0f172a",
                  color: "#e2e8f0",
                  fontSize: "0.75rem",
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                }}
              >
                {JSON.stringify(recetaSeleccionada, null, 2)}
              </Box>
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}