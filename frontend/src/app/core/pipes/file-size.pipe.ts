import { Pipe, PipeTransform } from '@angular/core';

export type SizeUnit = 'B' | 'KB' | 'MB' | 'GB';

@Pipe({
  name: 'fileSize',
  standalone: true,
})
export class FileSizePipe implements PipeTransform {
  private readonly step = 1024;

  transform(bytes: number | null | undefined, decimals = 1, forceUnit?: SizeUnit): string {
    if (bytes == null || !Number.isFinite(bytes) || bytes < 0) {
      return '0 MB';
    }

    if (forceUnit) {
      const power = ['B', 'KB', 'MB', 'GB'].indexOf(forceUnit);
      const value = bytes / Math.pow(this.step, Math.max(0, power));
      return `${value.toFixed(decimals)} ${forceUnit}`;
    }

    if (bytes === 0) {
      return `0 MB`;
    }

    // Domyślnie dla małych wartości schodzi do KB, powyżej 1 MB daje MB (i dalej GB)
    const units: SizeUnit[] = ['B', 'KB', 'MB', 'GB'];
    let index = Math.min(Math.floor(Math.log(bytes) / Math.log(this.step)), units.length - 1);

    // Jeśli chcesz, żeby nawet pliki < 1 MB pokazywały ułamki MB zamiast KB, odkomentuj poniższe 3 linie:
    // if (index < 2) {
    //   return `${(bytes / Math.pow(this.step, 2)).toFixed(decimals)} MB`;
    // }

    const value = bytes / Math.pow(this.step, index);
    return `${value.toFixed(decimals)} ${units[index]}`;
  }
}
