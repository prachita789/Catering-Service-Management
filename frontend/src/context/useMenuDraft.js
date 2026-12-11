import { createContext, useContext } from "react";

export const MenuDraftContext = createContext(null);

export function useMenuDraft() {
  const context = useContext(MenuDraftContext);

  if (!context) {
    throw new Error(
      "useMenuDraft must be used within MenuDraftProvider"
    );
  }

  return context;
}