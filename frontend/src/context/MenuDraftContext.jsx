import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

import { useAuth } from "./AuthContext";

import {
  isValidId,
  normalizeMenuIds,
  emptyMenuDraft,
  readMenuDraft,
  saveMenuDraft,
  clearMenuDraft,
} from "../utils/menuDraftStorage";

const MenuDraftContext = createContext(null);

const EMPTY_IDS = [];

// Reconcile the existing draft with the current account
function reconcileDraft(draft, scope) {
  // Admins and unsupported roles cannot create drafts
  if (scope === "blocked") {
    return emptyMenuDraft();
  }

  // Guests must not inherit an authenticated customer's draft
  if (scope === "guest") {
    return draft.ownerId === null
      ? draft
      : emptyMenuDraft();
  }

  const ownerId = scope.slice("customer:".length);

  // Adopt a guest draft or restore the same customer's draft
  if (
    draft.ownerId === null ||
    draft.ownerId === ownerId
  ) {
    return {
      ownerId,
      menuIds: draft.menuIds,
    };
  }

  // Never transfer a draft between different customers
  return emptyMenuDraft(ownerId);
}

export function MenuDraftProvider({ children }) {
  const { user, loading } = useAuth();

  // Support the ID fields returned by authentication endpoints
  const accountId = [user?._id, user?.id]
    .find(isValidId)
    ?.toLowerCase();

  const scope = loading
    ? null
    : !user
      ? "guest"
      : user.role === "customer" && accountId
        ? `customer:${accountId}`
        : "blocked";

  const [state, setState] = useState(() => ({
    scope: null,
    draft: readMenuDraft(),
  }));

  // Reconcile whenever the authenticated account changes
  useEffect(() => {
    if (scope === null) return;

    setState((prev) => {
      if (prev.scope === scope) return prev;

      return {
        scope,
        draft: reconcileDraft(prev.draft, scope),
      };
    });
  }, [scope]);

  // Prevent access before authentication and ownership are resolved
  const ready = scope !== null && state.scope === scope;
  const canSelect = ready && scope !== "blocked";

  // Persist only after ownership has been resolved
  useEffect(() => {
    if (!ready) return;

    if (scope === "blocked") {
      clearMenuDraft();
      return;
    }

    saveMenuDraft(state.draft);
  }, [ready, scope, state.draft]);

  const updateMenuIds = useCallback(
    (updater) => {
      if (!canSelect) return;

      setState((prev) => {
        if (prev.scope !== scope) return prev;

        const nextIds = normalizeMenuIds(
          updater(prev.draft.menuIds)
        );

        return {
          ...prev,
          draft: {
            ...prev.draft,
            menuIds: nextIds,
          },
        };
      });
    },
    [canSelect, scope]
  );

  const toggleDish = useCallback(
    (id) => {
      if (!isValidId(id)) return;

      const menuId = id.toLowerCase();

      updateMenuIds((ids) =>
        ids.includes(menuId)
          ? ids.filter((item) => item !== menuId)
          : [...ids, menuId]
      );
    },
    [updateMenuIds]
  );

  const removeDish = useCallback(
    (id) => {
      if (!isValidId(id)) return;

      updateMenuIds((ids) =>
        ids.filter((item) => item !== id.toLowerCase())
      );
    },
    [updateMenuIds]
  );

  const replaceMenuIds = useCallback(
    (ids) => {
      if (!Array.isArray(ids)) return;
      updateMenuIds(() => ids);
    },
    [updateMenuIds]
  );

  const clearDraft = useCallback(() => {
    updateMenuIds(() => []);
  }, [updateMenuIds]);

  const menuIds = canSelect
    ? state.draft.menuIds
    : EMPTY_IDS;

  return (
    <MenuDraftContext.Provider
      value={{
        menuIds,
        selectedCount: menuIds.length,
        ready,
        canSelect,
        toggleDish,
        removeDish,
        replaceMenuIds,
        clearDraft,
      }}
    >
      {children}
    </MenuDraftContext.Provider>
  );
}

export function useMenuDraft() {
  const context = useContext(MenuDraftContext);

  if (!context) {
    throw new Error(
      "useMenuDraft must be used within MenuDraftProvider"
    );
  }

  return context;
}