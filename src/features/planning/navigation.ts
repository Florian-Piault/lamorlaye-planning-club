/**
 * Ouverture du planning par la navigation, depuis un autre écran : le
 * paramètre `proposer=groupes-sans-cours` ouvre la fenêtre « Proposer pour les
 * groupes sans cours » sur le planning habituel (§7 bis). Le planning le
 * retire de l'adresse une fois la fenêtre ouverte : revenir par l'historique ne
 * la rouvre pas.
 */
import { useCallback } from "react";
import { useNavigate } from "react-router";

/** Paramètre de l'adresse du planning qui ouvre une fenêtre à l'arrivée. */
export const PROPOSE_PARAM = "proposer";
export const PROPOSE_FOR_GROUPS = "groupes-sans-cours";

/** Adresse du planning qui ouvre « Proposer pour les groupes sans cours ». */
export const GROUPS_PROPOSALS_PATH = `/planning?${PROPOSE_PARAM}=${PROPOSE_FOR_GROUPS}`;

/** L'adresse demande-t-elle « Proposer pour les groupes sans cours » ? */
export function asksGroupsProposals(search: string): boolean {
  return new URLSearchParams(search).get(PROPOSE_PARAM) === PROPOSE_FOR_GROUPS;
}

/**
 * Action qui mène au planning et y ouvre « Proposer pour les groupes sans
 * cours » (ex. « Placer les cours » du toast, après la composition des groupes).
 */
export function useOpenGroupsProposals(): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    navigate(GROUPS_PROPOSALS_PATH);
  }, [navigate]);
}
