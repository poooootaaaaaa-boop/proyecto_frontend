import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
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
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import "./AlmacenMedicamentos.css";

const API_URL = import.meta.env.VITE_API_URL;
const CAMPOS_PRINCIPALES = [
  "nombre",
  "codigo_interno",
  "cantidad_concentracion",
  "unidad_concentracion",
];
const CAMPOS_NO_VISIBLES = new Set([
  ...CAMPOS_PRINCIPALES,
  "id",
  "medicamento_local_id",
]);

function normalizar(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

function concentracion(item) {
  return [item.cantidad_concentracion, item.unidad_concentracion]
    .filter((valor) => valor !== null && valor !== undefined && valor !== "")
    .join(" ");
}

export default function AlmacenMedicamentos({
  modoSeleccion = false,
  onSeleccionar,
  medicamentosYaAgregados = [],
}) {
  const [items, setItems] = useState([]);
  const [buscar, setBuscar] = useState("");
  const [busquedaAplicada, setBusquedaAplicada] = useState("");
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [seleccionando, setSeleccionando] = useState(null);
  const [error, setError] = useState("");
  const [filtroError, setFiltroError] = useState(false);

  const idsAgregados = useMemo(
    () =>
      new Set(
        (Array.isArray(medicamentosYaAgregados) ? medicamentosYaAgregados : [])
          .map((id) => Number(id))
          .filter(Number.isFinite)
      ),
    [medicamentosYaAgregados]
  );

  const cargarMedicamentos = useCallback(async (refrescar = false) => {
    if (refrescar) {
      setActualizando(true);
    } else {
      setCargando(true);
    }
    setError("");

    try {
      const response = await axios.get(`${API_URL}/almacen/medicamentos`, {
        params: refrescar ? { refrescar: 1 } : undefined,
      });
      if (response.data?.ok === false) {
        setItems([]);
        setError(
          response.data.error || "No fue posible cargar el catálogo del almacén."
        );
        return;
      }

      const lista = Array.isArray(response.data?.data)
        ? response.data.data.filter(
            (item) => item !== null && typeof item === "object" && !Array.isArray(item)
          )
        : [];
      setItems(lista);
    } catch (requestError) {
      setItems([]);
      setFiltroError(!requestError.response);
      setError(
        requestError.response?.data?.error ||
          "No fue posible conectar con el almacén. Verifica tu conexión e inténtalo de nuevo."
      );
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  }, []);

  useEffect(() => {
    cargarMedicamentos();
  }, [cargarMedicamentos]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBusquedaAplicada(buscar);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [buscar]);

  const itemsFiltrados = useMemo(() => {
    const termino = normalizar(busquedaAplicada.trim());
    if (!termino) return items;

    return items.filter((item) =>
      [item.nombre, item.codigo_interno].some((valor) =>
        normalizar(valor).includes(termino)
      )
    );
  }, [busquedaAplicada, items]);

  const camposAdicionales = useMemo(() => {
    const keys = new Set();
    items.forEach((item) => {
      Object.keys(item).forEach((key) => {
        if (
          !CAMPOS_NO_VISIBLES.has(key) &&
          item[key] !== null &&
          item[key] !== undefined &&
          item[key] !== ""
        ) {
          keys.add(key);
        }
      });
    });
    return [...keys];
  }, [items]);

  const usarMedicamento = async (item) => {
    if (!item.codigo_interno) {
      setError("Este medicamento no tiene código interno para importarlo.");
      setFiltroError(false);
      return;
    }

    setSeleccionando(item.codigo_interno);
    setError("");
    setFiltroError(false);

    try {
      const response = await axios.post(
        `${API_URL}/almacen/medicamentos/importar`,
        { codigo_interno: item.codigo_interno }
      );
      const medicamento = response.data?.medicamento;
      if (!medicamento || typeof medicamento !== "object") {
        throw new Error("La respuesta no contiene el medicamento importado.");
      }
      onSeleccionar?.(medicamento);
    } catch (requestError) {
      setFiltroError(!requestError.response);
      setError(
        requestError.response?.data?.error ||
          "No fue posible importar el medicamento. Verifica tu conexión e inténtalo de nuevo."
      );
    } finally {
      setSeleccionando(null);
    }
  };

  const valorAdicional = (valor) =>
    typeof valor === "object" ? JSON.stringify(valor) : String(valor);

  return (
    <section className="almacen-medicamentos">
      <div className="almacen-medicamentos__toolbar">
        <TextField
          fullWidth
          size="small"
          label="Buscar por nombre o código interno"
          value={buscar}
          onChange={(event) => setBuscar(event.target.value)}
          InputProps={{
            startAdornment: <SearchRoundedIcon color="action" sx={{ mr: 1 }} />,
          }}
        />
        <Button
          variant="outlined"
          startIcon={<RefreshRoundedIcon />}
          onClick={() => cargarMedicamentos(true)}
          disabled={cargando || actualizando}
        >
          {actualizando ? "Actualizando..." : "Actualizar"}
        </Button>
      </div>

      {error && (
        <Alert
          className="almacen-medicamentos__error"
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => cargarMedicamentos()}
            >
              Reintentar
            </Button>
          }
        >
          {filtroError
            ? `${error} Comprueba que el servicio esté disponible.`
            : error}
        </Alert>
      )}

      {cargando ? (
        <Box className="almacen-medicamentos__state">
          <CircularProgress size={30} />
          <Typography color="text.secondary">Cargando medicamentos...</Typography>
        </Box>
      ) : itemsFiltrados.length === 0 ? (
        <Paper className="almacen-medicamentos__state" variant="outlined">
          <Typography color="text.secondary">
            {items.length === 0
              ? "El almacén no tiene medicamentos disponibles."
              : "No se encontraron medicamentos con esa búsqueda."}
          </Typography>
        </Paper>
      ) : (
        <>
          <TableContainer
            component={Paper}
            variant="outlined"
            className="almacen-medicamentos__desktop"
          >
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Código interno</TableCell>
                  <TableCell>Concentración</TableCell>
                  {camposAdicionales.map((campo) => (
                    <TableCell key={campo}>{campo.replaceAll("_", " ")}</TableCell>
                  ))}
                  {modoSeleccion && <TableCell align="right">Acción</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {itemsFiltrados.map((item, index) => {
                  const yaAgregado =
                    item.medicamento_local_id != null &&
                    idsAgregados.has(Number(item.medicamento_local_id));
                  return (
                    <TableRow key={item.codigo_interno || item.id || index} hover>
                      <TableCell>{item.nombre || "—"}</TableCell>
                      <TableCell>{item.codigo_interno || "—"}</TableCell>
                      <TableCell>{concentracion(item) || "—"}</TableCell>
                      {camposAdicionales.map((campo) => (
                        <TableCell key={campo}>
                          {valorAdicional(item[campo])}
                        </TableCell>
                      ))}
                      {modoSeleccion && (
                        <TableCell align="right">
                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => usarMedicamento(item)}
                            disabled={
                              yaAgregado ||
                              seleccionando === item.codigo_interno ||
                              !item.codigo_interno
                            }
                          >
                            {yaAgregado
                              ? "Ya agregado"
                              : seleccionando === item.codigo_interno
                                ? "Importando..."
                                : "Usar"}
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          <div className="almacen-medicamentos__mobile">
            {itemsFiltrados.map((item, index) => {
              const yaAgregado =
                item.medicamento_local_id != null &&
                idsAgregados.has(Number(item.medicamento_local_id));
              return (
                <Paper
                  key={item.codigo_interno || item.id || index}
                  variant="outlined"
                  className="almacen-medicamentos__card"
                >
                  <Typography fontWeight={700}>{item.nombre || "—"}</Typography>
                  <div className="almacen-medicamentos__card-details">
                    <span>
                      <strong>Código:</strong> {item.codigo_interno || "—"}
                    </span>
                    <span>
                      <strong>Concentración:</strong> {concentracion(item) || "—"}
                    </span>
                    {camposAdicionales.map((campo) => (
                      <span key={campo}>
                        <strong>{campo.replaceAll("_", " ")}:</strong>{" "}
                        {valorAdicional(item[campo])}
                      </span>
                    ))}
                  </div>
                  {modoSeleccion && (
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={() => usarMedicamento(item)}
                      disabled={
                        yaAgregado ||
                        seleccionando === item.codigo_interno ||
                        !item.codigo_interno
                      }
                    >
                      {yaAgregado
                        ? "Ya agregado"
                        : seleccionando === item.codigo_interno
                          ? "Importando..."
                          : "Usar"}
                    </Button>
                  )}
                </Paper>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
