import { Component } from "react";
import Sidebar from "../../components/farmacia/Sidebar";
import Topbar from "../../components/farmacia/Topbar";
import AlmacenMedicamentos from "../../components/AlmacenMedicamentos";

class AlmacenErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error("No se pudo cargar el almacén.", error);
  }

  render() {
    if (this.state.error) {
      return (
        <div role="alert" style={{ padding: "30px" }}>
          <h4>No se pudo cargar el almacén</h4>
          <p>{this.state.error.message}</p>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function Almacen() {
  return (
    <AlmacenErrorBoundary>
      <div style={{ display: "flex" }}>
        <Sidebar />
        <div style={{ flex: 1, background: "#f7f7f7", minHeight: "100vh" }}>
          <Topbar />
          <div style={{ padding: "30px" }}>
            <h4 className="mb-4">Almacén de medicamentos</h4>
            <AlmacenMedicamentos />
          </div>
        </div>
      </div>
    </AlmacenErrorBoundary>
  );
}
