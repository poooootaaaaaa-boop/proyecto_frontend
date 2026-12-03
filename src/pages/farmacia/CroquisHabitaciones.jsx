import { useMemo } from "react";
import BedroomChildRoundedIcon from "@mui/icons-material/HotelRounded";

const ESTADOS = {
  Disponible: { clase: "is-libre", etiqueta: "Libre" },
  Ocupada: { clase: "is-ocupada", etiqueta: "Ocupada" },
  Limpieza: { clase: "is-limpieza", etiqueta: "En limpieza" },
  Mantenimiento: { clase: "is-mant", etiqueta: "Mantenimiento" },
};

const nombrePaciente = (p) => p?.usuario?.nombre ?? p?.nombre ?? p?.correo ?? "Paciente";

const estilos = `
.cqh-title{display:inline-flex;align-items:center;gap:8px;margin:18px 0 10px 2px;font-size:11px;font-weight:800;letter-spacing:.6px;color:#1e3a5f}
.cqh-title i{width:10px;height:10px;border-radius:3px;display:inline-block;background:#0ea5e9}
.cqh-summary{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}
.cqh-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:14px;font-size:11px;font-weight:800}
.cqh-pill i{width:8px;height:8px;border-radius:50%;display:inline-block}
.cqh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.cqh-room{background:#fff;border:2px solid;border-radius:10px;padding:10px 12px;min-height:96px;display:flex;flex-direction:column;justify-content:space-between;gap:6px}
.cqh-head{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;color:#1e3a5f}
.cqh-state{font-size:13px;font-weight:800}
.cqh-sub{font-size:11px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cqh-room.is-libre{border-color:#16a34a}.cqh-room.is-libre .cqh-state{color:#15803d}
.cqh-room.is-ocupada{border-color:#dc2626}.cqh-room.is-ocupada .cqh-state{color:#b91c1c}
.cqh-room.is-limpieza{border-color:#f59e0b;background:#fffbeb}.cqh-room.is-limpieza .cqh-state{color:#b45309}
.cqh-room.is-mant{border-color:#94a3b8;background:#f1f5f9}.cqh-room.is-mant .cqh-state{color:#475569}
.cqh-pill.is-libre{background:#dcfce7;color:#15803d}.cqh-pill.is-libre i{background:#16a34a}
.cqh-pill.is-ocupada{background:#fee2e2;color:#b91c1c}.cqh-pill.is-ocupada i{background:#ef4444}
.cqh-pill.is-limpieza{background:#fef3c7;color:#b45309}.cqh-pill.is-limpieza i{background:#f59e0b}
.cqh-pill.is-mant{background:#e2e8f0;color:#475569}.cqh-pill.is-mant i{background:#94a3b8}
`;

export default function CroquisHabitaciones({ habitaciones = [], ocupaciones = [] }) {
  const ocupacionPorHab = useMemo(() => {
    const mapa = new Map();
    ocupaciones.forEach((o) => mapa.set(String(o.habitacion?.id ?? o.habitacion_id), o));
    return mapa;
  }, [ocupaciones]);

  const ordenadas = useMemo(
    () =>
      [...habitaciones].sort((a, b) =>
        String(a.numero ?? a.id).localeCompare(String(b.numero ?? b.id), "es", { numeric: true })
      ),
    [habitaciones]
  );

  const conteo = useMemo(() => {
    const c = { Disponible: 0, Ocupada: 0, Limpieza: 0, Mantenimiento: 0 };
    habitaciones.forEach((h) => {
      if (c[h.estado] !== undefined) c[h.estado] += 1;
    });
    return c;
  }, [habitaciones]);

  return (
    <>
      <style>{estilos}</style>

      <div className="cqh-title">
        <i />
        PABELLÓN DE HOSPITALIZACIÓN · HABITACIONES
      </div>

      <div className="cqh-summary">
        {Object.entries(ESTADOS).map(([estado, { clase, etiqueta }]) => (
          <span key={estado} className={`cqh-pill ${clase}`}>
            <i />
            {etiqueta}: {conteo[estado]}
          </span>
        ))}
      </div>

      {ordenadas.length === 0 ? (
        <div className="cq-empty">No hay habitaciones registradas.</div>
      ) : (
        <div className="cqh-grid">
          {ordenadas.map((h) => {
            const cfg = ESTADOS[h.estado] || ESTADOS.Mantenimiento;
            const ocupacion = ocupacionPorHab.get(String(h.id));
            return (
              <div key={h.id} className={`cqh-room ${cfg.clase}`}>
                <div className="cqh-head">
                  <span>HAB. {h.numero}</span>
                  <BedroomChildRoundedIcon style={{ fontSize: 16 }} />
                </div>
                <div>
                  <div className="cqh-state">{cfg.etiqueta}</div>
                  <div className="cqh-sub">
                    {h.estado === "Ocupada" && ocupacion
                      ? nombrePaciente(ocupacion.paciente)
                      : [h.tipo, h.piso ? `Piso ${h.piso}` : null].filter(Boolean).join(" · ") || "—"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}