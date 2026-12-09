# GEOlab Observatorio

Agencia Espacial del Paraguay (AEP) | GEOlab, Laboratorio de Observación de la Tierra y Sistemas de Información Geográfica.

Plataforma de monitoreo y análisis territorial mediante información hidrométrica, imágenes satelitales y herramientas geoespaciales.

## Observatorios

Versión pública 1.0.0 de ambos observatorios. La numeración de publicación no modifica las series históricas.

- [Observatorio Hidrológico del Paraguay](https://geolabaep.github.io/geolab-observatorio/): niveles, variaciones, series históricas y monitoreo de estaciones.
- [Observatorio de Inundaciones](https://geolabaep.github.io/geolab-observatorio/inundaciones/): exposición topográfica, escenarios de crecida y contraste con Sentinel-1 y Sentinel-2.

## Datos y metodología

Fuente hidrométrica: DMH/DINAC. Consultas programadas a las 09:00, 10:00, 11:00 y 12:00 (Paraguay), sujetas a disponibilidad de la fuente y ejecución de GitHub Actions. La recuperación histórica conserva registros oficiales sin interpolar ausencias.

Fuentes complementarias: Copernicus, Microsoft Planetary Computer, AWS Terrain Tiles, OpenStreetMap y Esri.

Las estimaciones topográficas y la detección satelital son experimentales; no constituyen pronósticos ni sustituyen estudios hidrodinámicos o protocolos de emergencia.

Desarrollado por Ing. Thanya Idoyaga.
