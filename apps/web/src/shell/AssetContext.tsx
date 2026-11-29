import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { getAssets } from '../persistence/assets';
import { Document, getElementDefinition } from '@studio-hybrid/core';

interface AssetContextType {
  urls: Record<string, string>;
  resolveAssetId: (id: string) => string | undefined;
}

const AssetContext = createContext<AssetContextType>({
  urls: {},
  resolveAssetId: () => undefined,
});

export const useAssetUrls = () => useContext(AssetContext);

export function AssetProvider({ children, document }: { children: React.ReactNode; document: Document }) {
  const [urls, setUrls] = useState<Record<string, string>>({});

  // Extract all asset IDs from the document
  const assetIds = useMemo(() => {
    const ids = new Set<string>();
    document.pages.forEach((page) => {
      page.elements.forEach((el) => {
        const def = getElementDefinition(el);
        if (def?.getAssetIds) {
          def.getAssetIds(el).forEach((id) => ids.add(id));
        }
      });
    });
    return Array.from(ids).filter((id) => id !== '__placeholder__');
  }, [document]);

  useEffect(() => {
    let active = true;
    const fetch = async () => {
      if (assetIds.length === 0) return;
      const records = await getAssets(assetIds);
      if (!active) return;

      setUrls((prev) => {
        const next = { ...prev };
        let changed = false;
        records.forEach((r) => {
          if (!next[r.id]) {
            next[r.id] = URL.createObjectURL(r.blob);
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    };
    fetch();
    return () => {
      active = false;
    };
  }, [assetIds]);

  const value = useMemo(
    () => ({
      urls,
      resolveAssetId: (id: string) => urls[id],
    }),
    [urls]
  );

  return <AssetContext.Provider value={value}>{children}</AssetContext.Provider>;
}
