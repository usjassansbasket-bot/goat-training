import { describe, it, expect } from 'vitest';
import { parseCSV, parseNumber, parseDuration, classifyType, parseGarmin, previewImport, estimateEffort } from '../src/lib/garmin.js';

const EN = `Activity Type,Date,Favorite,Title,Distance,Calories,Time,Avg HR,Max HR,Aerobic TE,Total Ascent
Running,2026-12-10 07:30:00,false,"Morning Run",10.52,"650",00:52:10,150,172,3.4,"1,050"
Trail Running,2026-12-12 09:00:00,false,Long trail,"21.30","1,400",02:05:00,140,165,3.0,"1,230"
Track Cycling,2026-12-13 10:00:00,false,Vélodrome,30.00,500,01:00:00,140,170,3.0,0
Pool Swim,2026-12-13 18:00:00,false,Swim,"1,500",300,00:40:00,130,150,2.0,--
Basketball,2026-12-14 20:00:00,false,Match vs Lyon,0.00,700,01:30:00,155,185,4.1,--
Strength Training,2026-12-15 18:00:00,false,Muscu,0.00,200,00:50:00,110,140,1.5,--
`;

const FR = `Type d'activité;Date;Favori;Titre;Distance;Calories;Durée;Fréquence cardiaque moyenne;Fréquence cardiaque maximale;TE aérobie;Ascension totale
Course à pied;2026-12-10 07:30:00;false;Fractionné 10x400;8,40;500;00:45:00;160;180;3,8;1 050
Vélo sur piste;2026-12-11 10:00:00;false;Piste;30,0;500;01:00:00;140;170;3,0;0
`;

describe('Garmin', () => {
  it('lit les guillemets, virgules et points-virgules', () => {
    expect(parseCSV('a,"b,c",d\n1,"x ""y""",3')).toEqual([['a', 'b,c', 'd'], ['1', 'x "y"', '3']]);
    expect(parseCSV('a;b\n8,40;2')).toEqual([['a', 'b'], ['8,40', '2']]);
  });

  it('dénivelé en anglais : « 1,050 » vaut 1 050 m, pas 1,05', () => {
    expect(parseNumber('1,050', 'en')).toBe(1050);
    expect(parseNumber('10.52', 'en')).toBe(10.52);
    expect(parseNumber('1 050', 'fr')).toBe(1050);
    expect(parseNumber('8,40', 'fr')).toBe(8.4);
    expect(parseNumber('--', 'en')).toBeNull();
  });

  it('durées', () => {
    expect(parseDuration('00:52:10')).toBeCloseTo(52.2, 1);
    expect(parseDuration('45:30')).toBe(45.5);
  });

  it('vélo sur piste écarté avant de reconnaître « piste »', () => {
    expect(classifyType('Track Cycling')).toBeNull();
    expect(classifyType('Vélo sur piste')).toBeNull();
    expect(classifyType('Track Running')).toBe('course');
    expect(classifyType('Course sur piste')).toBe('course');
    expect(classifyType('Pool Swim')).toBeNull();
    expect(classifyType('Basketball')).toBe('basket');
  });

  it('fichier anglais : ignore vélo et natation, devine le type et l’effort', () => {
    const { sessions, ignored, errors } = parseGarmin(EN);
    expect(errors).toEqual([]);
    expect(ignored).toHaveLength(2);
    expect(sessions.map((s) => s.sport)).toEqual(['course', 'course', 'basket', 'muscu']);
    expect(sessions[0]).toMatchObject({ subtype: 'footing', distance_km: 10.52, elevation_m: 1050, effort: 7, source: 'garmin' });
    expect(sessions[1]).toMatchObject({ subtype: 'sortie_longue', elevation_m: 1230 });
    expect(sessions[2].subtype).toBe('match');
  });

  it('fichier français', () => {
    const { sessions, ignored } = parseGarmin(FR);
    expect(ignored).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ subtype: 'fractionne', distance_km: 8.4, elevation_m: 1050, effort: 8 });
  });

  it('refuse un fichier qui n’est pas un export Garmin', () => {
    expect(parseGarmin('a,b\n1,2').errors[0]).toMatch(/Garmin/);
  });

  it('effort estimé sans Training Effect, à partir de la FC', () => {
    expect(estimateEffort({ avgHr: 165, maxHr: 190 }, 'course', 'footing')).toBe(7);
    expect(estimateEffort({}, 'course', 'fractionne')).toBe(7);
  });

  it('aperçu : doublons déjà importés et séance notée à la main le même jour', () => {
    const { sessions } = parseGarmin(EN);
    const existing = [
      { ...sessions[0], id: 'x' },
      { id: 'm', sport: 'basket', date: '2026-12-14', source: 'manuel' },
    ];
    const prev = previewImport([...sessions, sessions[1]], existing);
    expect(prev.map((p) => p.status)).toEqual(['deja_importee', 'nouvelle', 'doublon_possible', 'nouvelle', 'deja_importee']);
    expect(prev[2].include).toBe(false);
    expect(prev[2].conflicts[0].id).toBe('m');
  });
});
