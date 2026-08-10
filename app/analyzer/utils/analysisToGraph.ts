export type GraphNode = {
  id: string;
  label: string;
  category: string;
  match?: number; // 0-100 percentage if applicable
  info?: string;
};

export type GraphLink = {
  source: string;
  target: string;
  type: string;
};

/**
 * Convert AnalysisResult into graph-compatible nodes and links.
 *
 * Keeps it simple: center RESUME node, 3 category clusters (Matched, Missing,
 * Strengths), each with up to 6 child items to avoid visual clutter.
 */
export function analysisToGraph(analysis: {
  atsScore: number;
  strengths: string[];
  improvements: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
}): { nodes: GraphNode[]; links: GraphLink[] } {
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];

  const MAX_ITEMS_PER_CATEGORY = 6;

  // Central resume node
  nodes.push({
    id: 'resume',
    label: 'RESUME',
    category: 'resume',
    match: analysis.atsScore,
    info: `ATS Score: ${analysis.atsScore}/100`,
  });

  // Helper
  const addCategory = (
    id: string,
    label: string,
    items: string[],
    match: number | undefined,
    infoPrefix: string,
  ) => {
    if (items.length === 0) return;

    nodes.push({ id, label, category: id });
    links.push({ source: 'resume', target: id, type: 'contains' });

    const capped = items.slice(0, MAX_ITEMS_PER_CATEGORY);
    capped.forEach((item, idx) => {
      const nodeId = `${id}-${idx}`;
      nodes.push({
        id: nodeId,
        label: item.length > 22 ? item.slice(0, 20) + '…' : item,
        category: id,
        match,
        info: `${infoPrefix}: ${item}`,
      });
      links.push({ source: id, target: nodeId, type: 'item' });
    });

    // Show overflow count
    if (items.length > MAX_ITEMS_PER_CATEGORY) {
      const overflowId = `${id}-more`;
      nodes.push({
        id: overflowId,
        label: `+${items.length - MAX_ITEMS_PER_CATEGORY} more`,
        category: id,
        match,
        info: items.slice(MAX_ITEMS_PER_CATEGORY).join(', '),
      });
      links.push({ source: id, target: overflowId, type: 'item' });
    }
  };

  addCategory('matched', 'Matched Skills', analysis.matchedKeywords, 100, 'Matched');
  addCategory('missing', 'Missing Keywords', analysis.missingKeywords, 0, 'Missing');
  addCategory('strengths', 'Strengths', analysis.strengths, undefined, 'Strength');
  addCategory('improvements', 'Improvements', analysis.improvements, undefined, 'Improve');

  return { nodes, links };
}
