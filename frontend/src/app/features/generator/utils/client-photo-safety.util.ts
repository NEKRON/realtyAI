/**
 * Utilidad de seguridad inmediata en cliente para prevenir la subida
 * de archivos con nombres o metadatos explícitos no permitidos.
 */
export async function fastClientSafetyCheck(
  dataUrl: string,
  fileName?: string
): Promise<{ isSafe: boolean; reason?: string }> {
  // 1. Detección por nombre de archivo explícito
  if (fileName) {
    const cleanFileName = fileName.toLowerCase();
    const forbiddenKeywords = [
      'porn', 'nsfw', 'nude', 'desnudo', 'desnuda', 'sexo', 'erotic',
      'gore', 'sangre', 'pedofilia', 'hentai', 'boobs', 'penis', 'vagina', 'erotica'
    ];

    for (const kw of forbiddenKeywords) {
      if (cleanFileName.includes(kw)) {
        return {
          isSafe: false,
          reason: 'El nombre del archivo contiene palabras o indicadores de contenido no permitido.'
        };
      }
    }
  }

  // 2. Validación de formato de imagen y carga segura en Image
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject();
      img.src = dataUrl;
    });

    if (img.naturalWidth < 30 || img.naturalHeight < 30) {
      return {
        isSafe: false,
        reason: 'La resolución de la imagen es demasiado baja para un listado inmobiliario.'
      };
    }
  } catch {
    // Si falla la carga local, se permite continuar para validación en backend
  }

  return { isSafe: true };
}
