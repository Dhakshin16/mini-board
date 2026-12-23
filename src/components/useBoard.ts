"use client";

import { useStore } from "zustand";
import { indexedDbRepository } from "@/lib/repository";
import { sampleIssues } from "@/lib/sample";
import { createBoardStore, type BoardState } from "@/lib/store";

export const boardStore = createBoardStore(indexedDbRepository(), sampleIssues);

export const useBoard = <T,>(selector: (state: BoardState) => T) => useStore(boardStore, selector);
