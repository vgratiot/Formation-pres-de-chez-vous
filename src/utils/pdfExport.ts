import { jsPDF } from 'jspdf';
import { DEPARTMENTS } from '../data/sectorsAndEnvies';
import { Establishment } from '../types/orientation';

export function exportSelectionToPdf(
  selectedEstablishments: Establishment[],
  homeLabel?: string | null
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  // Header
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Mon orientation, près de chez moi', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const dateStr = new Date().toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  doc.text(
    `Ma sélection personnalisée (${selectedEstablishments.length} établissement${selectedEstablishments.length > 1 ? 's' : ''}) — Exporté le ${dateStr}`,
    margin,
    19
  );

  y = 34;

  if (homeLabel) {
    doc.setTextColor(51, 65, 85);
    doc.setFontSize(9.5);
    doc.text(`Point de départ renseigné : ${homeLabel}`, margin, y);
    y += 7;
  }

  doc.setTextColor(71, 85, 105);
  doc.setFontSize(9);
  const intro =
    'Document préparatoire pour échanger avec votre famille, votre professeur principal ou votre psychologue de l’Éducation nationale.';
  doc.text(intro, margin, y, { maxWidth });
  y += 10;

  selectedEstablishments.forEach((est, index) => {
    const deptName =
      DEPARTMENTS.find((d) => d.code === est.department)?.name || est.department;
    const modalities = est.modalities.join(' / ');
    const siteLink = est.website || est.onisepUrl || 'Non communiqué';

    ensureSpace(58);

    // Subtle card outline
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, y, maxWidth, 12, 2, 2, 'FD');

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(`${index + 1}. ${est.name}`, margin + 3, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `${est.subType} · ${est.statusDetail || est.status} · ${est.commune} (${est.department} - ${deptName})`,
      margin + 3,
      y + 10
    );

    y += 16;

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9);

    const lines: string[] = [
      `Adresse : ${est.address}${est.postalCode ? `, ${est.postalCode}` : ''} ${est.commune}`,
      `Contact : ${est.phone}${est.email ? ` · ${est.email}` : ''}`,
      `Site / Fiche : ${siteLink}`,
      `Internat : ${est.internat}${est.internatDetails ? ` (${est.internatDetails})` : ''} | Restauration : ${est.restauration}`,
      `Modalités : ${modalities || 'Voie scolaire'}`,
    ];

    lines.forEach((line) => {
      ensureSpace(6);
      const wrapped = doc.splitTextToSize(line, maxWidth - 4);
      doc.text(wrapped, margin + 2, y);
      y += wrapped.length * 4.5;
    });

    ensureSpace(10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Formations proposées :', margin + 2, y + 1);
    y += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    if (est.formations.length === 0) {
      doc.text('• Offre détaillée à consulter sur la fiche ONISEP ou le site de l’établissement.', margin + 4, y);
      y += 5.5;
    } else {
      est.formations.forEach((f) => {
        const fLine = `• ${f.title} [${f.diploma} · ${f.modalities.join(' / ')}] — Secteur : ${f.sectors.join(', ')}`;
        const wrapped = doc.splitTextToSize(fLine, maxWidth - 6);
        ensureSpace(wrapped.length * 4.2 + 2);
        doc.text(wrapped, margin + 4, y);
        y += wrapped.length * 4.2 + 1;
      });
    }

    if (est.languages.length > 0 || est.specialSections.length > 0 || est.sportSections.length > 0) {
      const extras = [
        est.languages.length > 0 ? `Langues : ${est.languages.join(', ')}` : '',
        est.specialSections.length > 0
          ? `Dispositifs : ${est.specialSections.join(', ')}`
          : '',
        est.sportSections.length > 0
          ? `Sections sportives : ${est.sportSections.join(', ')}`
          : '',
      ]
        .filter(Boolean)
        .join(' | ');
      const wrappedExtras = doc.splitTextToSize(extras, maxWidth - 4);
      ensureSpace(wrappedExtras.length * 4.2 + 3);
      doc.setTextColor(71, 85, 105);
      doc.text(wrappedExtras, margin + 2, y + 1);
      y += wrappedExtras.length * 4.2 + 2;
    }

    y += 6;
  });

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Mon orientation, près de chez moi (Départements 02, 51, 60, 77, 80) — Page ${i}/${totalPages}`,
      margin,
      pageHeight - 8
    );
  }

  doc.save('ma-selection-orientation.pdf');
}
