export async function uploadRecipeImages(storage, coverFile, steps) {
  const uploadedPaths = [];
  const upload = async (file) => {
    const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
    if (!extension) throw new Error('Nepodporovaný typ obrázka.');
    const path = `${crypto.randomUUID()}.${extension}`;
    const { error } = await storage.upload(path, file, { contentType: file.type });
    if (error) throw error;
    uploadedPaths.push(path);
    return storage.getPublicUrl(path).data.publicUrl;
  };

  try {
    const coverImage = coverFile ? await upload(coverFile) : null;
    const result = {};
    for (const section of ['main', 'side']) {
      result[section] = [];
      for (const step of steps[section]) {
        const { pendingFiles = [], ...savedStep } = step;
        const photos = [...savedStep.photos];
        for (const { file } of pendingFiles) photos.push(await upload(file));
        result[section].push({ ...savedStep, photos });
      }
    }
    return { coverImage, steps: result, uploadedPaths };
  } catch (error) {
    if (uploadedPaths.length) {
      try {
        const { error: cleanupError } = await storage.remove(uploadedPaths);
        if (cleanupError) throw cleanupError;
      } catch (cleanupError) {
        console.error('Nepodarilo sa odstrániť nenaviazané obrázky:', cleanupError);
        throw new Error(`${error.message || 'Chyba nahrávania'} Nahrané obrázky mohli zostať v Storage.`);
      }
    }
    throw error;
  }
}
