import {
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import AlmacenMedicamentos from "./AlmacenMedicamentos";

export default function AlmacenModal({
  open,
  onClose,
  onSeleccionar,
  medicamentosYaAgregados = [],
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      aria-labelledby="almacen-modal-title"
    >
      <DialogTitle
        id="almacen-modal-title"
        sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
      >
        Seleccionar medicamento del almacén
        <IconButton aria-label="Cerrar almacén" onClick={onClose} edge="end">
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <AlmacenMedicamentos
          modoSeleccion
          onSeleccionar={onSeleccionar}
          medicamentosYaAgregados={medicamentosYaAgregados}
        />
      </DialogContent>
    </Dialog>
  );
}
