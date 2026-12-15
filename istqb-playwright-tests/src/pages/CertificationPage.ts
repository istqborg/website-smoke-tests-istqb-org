import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';
import type { Certification } from '../data/certifications';
import { certificationPath } from '../data/certifications';

export interface MaterialRow {
  label: string;
  iconHref: string | null;
  textHref: string;
}

export class CertificationPage extends BasePage {
  async open(certification: Certification): Promise<void> {
    await this.goto(certificationPath(certification));
  }

  downloadMaterialsHeading(): Locator {
    return this.page
      .getByRole('heading', { name: /download materials/i })
      .first();
  }

  async materialRows(): Promise<MaterialRow[]> {
    return this.page.evaluate(() => {
      const anchors = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('a[href*="sdm_process_download"]'),
      );
      const rows: { label: string; iconHref: string | null; textHref: string }[] = [];
      let pendingIcon: string | null = null;
      for (const a of anchors) {
        const label = (a.textContent ?? '').replace(/\s+/g, ' ').trim();
        if (label === '') {
          pendingIcon = a.href;
        } else {
          rows.push({ label, iconHref: pendingIcon, textHref: a.href });
          pendingIcon = null;
        }
      }

      const seen = new Set<string>();
      return rows.filter((r) => {
        const key = `${r.iconHref}|${r.textHref}|${r.label}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    });
  }
}
