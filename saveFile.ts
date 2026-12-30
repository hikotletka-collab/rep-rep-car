// В обычном браузере файл скачивается. В приложении Android открывается системное окно
// «Поделиться», где можно сохранить файл в память телефона, в галерею или отправить.
type Native = { Filesystem: { writeFile: (o: object) => Promise<{ uri: string }> }; Share: { share: (o: object) => Promise<unknown> } };
const capacitor = () => (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: Native } }).Capacitor;

const toBase64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

export async function saveFile(name: string, blob: Blob) {
  const cap = capacitor();
  if (cap?.isNativePlatform?.() && cap.Plugins?.Filesystem && cap.Plugins?.Share) {
    try {
      const written = await cap.Plugins.Filesystem.writeFile({ path: name, data: await toBase64(blob), directory: 'CACHE' });
      await cap.Plugins.Share.share({ title: name, url: written.uri, dialogTitle: 'Сохранить или отправить файл' });
    } catch (error) {
      // Закрытое окно «Поделиться» не ошибка.
      if (!/cancel/i.test(String(error))) window.alert('Не удалось сохранить файл. Попробуйте ещё раз.');
    }
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}
