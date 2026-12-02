import { Nav, Offcanvas } from "react-bootstrap";
import { NavLink } from "react-router-dom";
import { useState } from "react";
import { useMediaQuery } from "@mui/material";
import LogoutModal from "./LogoutModal";

export default function Sidebar() {

  const [openLogout, setOpenLogout] = useState(false);
  const [show, setShow] = useState(false);

  // DETECTA MOBILE
  const isMobile = useMediaQuery("(max-width:900px)");

  const handleClose = () => setShow(false);
  const handleShow = () => setShow(true);
  const usuario = JSON.parse(localStorage.getItem("usuario") || "null");

  const linkStyle = ({ isActive }) => ({
    display: "flex",
    alignItems: "center",
    gap: "10px",
    color: "#fff",
    padding: "10px 15px",
    borderRadius: "10px",
    textDecoration: "none",
    background: isActive ? "rgba(255,255,255,0.15)" : "transparent",
    fontWeight: isActive ? "600" : "400",
    transition: "0.2s",
  });

  const sidebarContent = (
    <>
      <div
        style={{
          fontSize: "22px",
          fontWeight: "700",
          marginBottom: "35px",
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <i className="bi bi-hospital"></i>
        CliniConnect
      </div>
      {/* USUARIO */}
<div style={{ marginBottom: "25px", paddingLeft: "5px" }}>
  <div style={{ fontWeight: "600" }}>
    {usuario?.nombre || "Usuario"}
  </div>
</div>

      <Nav className="flex-column gap-2">

        <Nav.Link as={NavLink} to="/farmacia/Home" style={linkStyle}>
          <i className="bi bi-house-door"></i>
          Inicio
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/dashboard" style={linkStyle}>
          <i className="bi bi-speedometer2"></i>
          Dashboard
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/RecetasMedicas" style={linkStyle}>
          <i className="bi bi-file-earmark-medical"></i>
          Recetas Médicas
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/recetas-clinica" style={linkStyle}>
          <i className="bi bi-journal-medical"></i>
          Recetas de la Clínica
        </Nav.Link>

<Nav.Link as={NavLink} to="/farmacia/prueba" style={linkStyle}>
  <i className="bi bi-arrow-left-right"></i>
  Altas y bajas
</Nav.Link>
<Nav.Link as={NavLink} to="/farmacia/ingresos-egresos" style={linkStyle}>
  <i className="bi bi-clipboard2-pulse"></i>
  Ingresos y Egresos
</Nav.Link>
<Nav.Link as={NavLink} to="/farmacia/insumos-estancia" style={linkStyle}>
  <i className="bi bi-prescription2"></i>
  Insumos de estancia
</Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/inventario" style={linkStyle}>
          <i className="bi bi-box-seam"></i>
          Inventario
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/almacen" style={linkStyle}>
          <i className="bi bi-box2"></i>
          Almacén
        </Nav.Link>
        


        <Nav.Link as={NavLink} to="/farmacia/medicinas-caducadas" style={linkStyle}>
          <i className="bi bi-hourglass-bottom"></i>
          Medicamentos Caducados
        </Nav.Link>



        <Nav.Link as={NavLink} to="/farmacia/Distribuidores" style={linkStyle}>
          <i className="bi bi-truck"></i>
          Distribuidores
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/doctores" style={linkStyle}>
          <i className="bi bi-person-badge"></i>
          Doctores
        </Nav.Link>
      



        
       <Nav.Link as={NavLink} to="/clinica/asistencias" style={linkStyle}>
  <i className="bi bi-person-check"></i>
  Asistencias
</Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/sesiones-doctores" style={linkStyle}>
          <i className="bi bi-clock-history"></i>
          Entradas y salidas
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/agregar-consultorios" style={linkStyle}>
          <i className="bi bi-person-badge"></i>
          Consultorios
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/configurar-pago-doctor" style={linkStyle}>
          <i className="bi bi-person-badge"></i>
          Configurar Pago
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/asignar-doctor-consultorio" style={linkStyle}>
          <i className="bi bi-person-badge"></i>
          Asignar Doctor a Consultorio
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/prueba-consentimiento-firma" style={linkStyle}>
          <i className="bi bi-person-badge"></i>
          Acepto
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/reporte-habitacion" style={linkStyle}>
          <i class="bi bi-card-checklist"></i>
          Reporte Habitacion
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/gestion-personal" style={linkStyle}>
          <i class="bi bi-card-list"></i>
          Gestion Personal
        </Nav.Link>

      </Nav>

      <div style={{ marginTop: "auto" }}>
        <hr style={{ borderColor: "rgba(255,255,255,0.3)" }} />
        {/* 🌟 NUEVO BOTÓN: MEJORAR PLAN */}
        <Nav.Link as={NavLink} to="/Medicos/planes" style={linkStyle}>
          <i className="bi bi-star-fill" style={{ color: "#ffd700" }}></i>
          Mejorar Plan
        </Nav.Link>

        <Nav.Link as={NavLink} to="/farmacia/configuracion" style={linkStyle}>
          <i className="bi bi-gear"></i>
          Configuración
        </Nav.Link>

        <Nav.Link
          onClick={() => setOpenLogout(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            color: "#ffdddd",
            padding: "10px 15px",
            borderRadius: "10px",
            cursor: "pointer",
          }}
        >
          <i className="bi bi-box-arrow-right"></i>
          Cerrar sesión
        </Nav.Link>
      </div>
    </>
  );

  return (
    <>

      {/* BOTON HAMBURGUESA SOLO MOVIL */}
      {isMobile && (
        <button
          onClick={handleShow}
          style={{
            position: "fixed",
            top: "15px",
            left: "15px",
            zIndex: 2000,
            background: "#1f3fa3",
            border: "none",
            color: "white",
            padding: "10px 12px",
            borderRadius: "8px",
            cursor: "pointer"
          }}
        >
          <i className="bi bi-list" style={{ fontSize: "20px" }}></i>
        </button>
      )}

      {/* SIDEBAR DESKTOP */}
      {!isMobile && (
        <div
          style={{
            width: "250px",
            background: "linear-gradient(180deg,#1f3fa3,#162c73)",
            color: "#fff",
            minHeight: "100vh",
            padding: "25px 20px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {sidebarContent}
        </div>
      )}

      {/* SIDEBAR MOVIL */}
      <Offcanvas show={show} onHide={handleClose}>
        <Offcanvas.Body
          style={{
            background: "linear-gradient(180deg,#1f3fa3,#162c73)",
            color: "#fff",
            display: "flex",
            flexDirection: "column",
            padding: "25px 20px",
          }}
        >
          {sidebarContent}
        </Offcanvas.Body>
      </Offcanvas>

      <LogoutModal
        open={openLogout}
        handleClose={() => setOpenLogout(false)}
      />

    </>
  );
}