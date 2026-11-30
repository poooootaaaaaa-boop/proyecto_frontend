
import { useEffect } from 'react';
import { embedDashboard } from '@superset-ui/embedded-sdk';
import axios from 'axios';
function DashboardSuperset() {

    useEffect(() => {

        const cargarDashboard = async () => {
            const mountPoint = document.getElementById('superset-container');

            try {
                await embedDashboard({
                    id: '1416d46d-1413-45e4-8f3d-3ef56b4fb602',
                    supersetDomain: 'http://localhost:8088',
                    mountPoint,

                    fetchGuestToken: async () => {
                        const response = await axios.get(
                            `${import.meta.env.VITE_API_URL}/superset/guest-token`
                        );

                        return response.data.token;
                    },

                    dashboardUiConfig: {
                        hideTitle: true,
                        filters: { expanded: false },
                    },
                });

                // Ajustar el iframe al tamaño del contenedor
                const iframe = mountPoint.querySelector('iframe');

                if (iframe) {
                    iframe.style.width = '100%';
                    iframe.style.height = '100%';
                    iframe.style.minHeight = '800px';
                    iframe.style.border = 'none';
                }

            } catch (error) {
                console.error('Error al cargar Superset:', error);
            }
        };

        cargarDashboard();

    }, []);

    return (
        <div
            id="superset-container"
            style={{
                width: '100%',
                minWidth: 0,
                height: '100vh',
                minHeight: '800px',
                overflow: 'auto'
            }}
        />
    );
}

export default DashboardSuperset;
