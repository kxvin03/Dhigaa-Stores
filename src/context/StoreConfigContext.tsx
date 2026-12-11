'use client';

import React, { createContext, useContext } from 'react';
import { DEFAULT_SETTINGS, DEFAULT_THEME, type StoreConfig } from '@/lib/storeConfigShared';

const StoreConfigContext = createContext<StoreConfig>({ settings: DEFAULT_SETTINGS, theme: DEFAULT_THEME });

/** Provided by the root layout with the config loaded from the database on each request. */
export function StoreConfigProvider({ config, children }: { config: StoreConfig; children: React.ReactNode }) {
  return <StoreConfigContext.Provider value={config}>{children}</StoreConfigContext.Provider>;
}

/** Store settings + theme as edited in Admin → Settings / Theme / CMS. */
export function useStoreConfig(): StoreConfig {
  return useContext(StoreConfigContext);
}

export function useStoreSettings() {
  return useContext(StoreConfigContext).settings;
}
