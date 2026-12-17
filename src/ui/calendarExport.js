// Envoi d'un fichier .ics vers le calendrier du téléphone.
// iPhone : le partage propose « Calendrier » ; sinon le fichier s'ouvre ou se télécharge
// et l'iPhone propose « Ajouter tous les événements ».
import { buildICS } from '../lib/planning.js';

export async function exportToCalendar(items, { name = 'GOAT Training', fileName = 'goat-training.ics' } = {}) {
  if (!items.length) return { ok: false, reason: 'Rien à envoyer : aucune séance à venir.' };
  const ics = buildICS(items, { calName: name });
  const file = new File([ics], fileName, { type: 'text/calendar' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      return { ok: true };
    }
  } catch (e) {
    if (e?.name === 'AbortError') return { ok: false, reason: null };
  }
  try {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'Ton navigateur bloque l\'envoi du fichier ici. Ça marchera dans l\'appli installée sur ton téléphone.' };
  }
}

// Une séance de la semaine → événement de calendrier.
export const toCalItem = (it) => ({
  key: it.key, date: it.date, time: it.time || null, duration: it.duration || 45,
  title: `${it.title}${it.duration ? ` · ${it.duration >= 60 ? `${Math.floor(it.duration / 60)} h ${String(it.duration % 60).padStart(2, '0')}` : `${it.duration} min`}` : ''}`,
  details: [it.details || it.workout?.details, 'Planifié avec GOAT Training'].filter(Boolean).join('\n'),
});
