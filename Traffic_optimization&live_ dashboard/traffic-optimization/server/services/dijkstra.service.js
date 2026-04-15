/**
 * DijkstraService — pure implementation of Dijkstra's shortest-path algorithm.
 *
 * Uses a priority queue (min-heap via sorted array) to find the
 * shortest weighted path from a source node to a destination node
 * in the graph G(V, E).
 *
 * Time Complexity:  O((V + E) log V)  with a proper min-heap
 * Space Complexity: O(V)
 */

class MinHeap {
  constructor() {
    this.heap = [];
  }

  /** Insert a { node, cost } pair */
  push(item) {
    this.heap.push(item);
    this._bubbleUp(this.heap.length - 1);
  }

  /** Extract the pair with the smallest cost */
  pop() {
    if (this.heap.length === 0) return null;
    const min = this.heap[0];
    const end = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = end;
      this._sinkDown(0);
    }
    return min;
  }

  get size() {
    return this.heap.length;
  }

  // ── Internal helpers ──────────────────────────────────────
  _bubbleUp(idx) {
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (this.heap[parent].cost <= this.heap[idx].cost) break;
      [this.heap[parent], this.heap[idx]] = [this.heap[idx], this.heap[parent]];
      idx = parent;
    }
  }

  _sinkDown(idx) {
    const length = this.heap.length;
    while (true) {
      let smallest = idx;
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      if (left < length && this.heap[left].cost < this.heap[smallest].cost)
        smallest = left;
      if (right < length && this.heap[right].cost < this.heap[smallest].cost)
        smallest = right;
      if (smallest === idx) break;
      [this.heap[smallest], this.heap[idx]] = [this.heap[idx], this.heap[smallest]];
      idx = smallest;
    }
  }
}

class DijkstraService {
  /**
   * Run Dijkstra's algorithm on the given adjacency list.
   *
   * @param {Object} adjacencyList  — { nodeId: [{ neighbor, distance, weight }] }
   * @param {string} sourceId       — starting node ID
   * @param {string} destId         — target node ID
   * @returns {{ path: string[], totalDistance: number, totalWeight: number } | null}
   */
  static findShortestPath(adjacencyList, sourceId, destId) {
    // Distances table (shortest weight to each node)
    const dist = {};
    // Actual road-distance accumulated
    const distActual = {};
    // Previous node in optimal path
    const prev = {};
    // Visited set
    const visited = new Set();

    // Initialise all nodes to Infinity
    for (const nodeId of Object.keys(adjacencyList)) {
      dist[nodeId] = Infinity;
      distActual[nodeId] = Infinity;
      prev[nodeId] = null;
    }

    // Source node is unknown to graph
    if (!(sourceId in dist) || !(destId in dist)) {
      return null;
    }

    dist[sourceId] = 0;
    distActual[sourceId] = 0;

    // Priority queue seeded with source
    const pq = new MinHeap();
    pq.push({ node: sourceId, cost: 0 });

    while (pq.size > 0) {
      const { node: current, cost: currentCost } = pq.pop();

      // Skip if already finalised
      if (visited.has(current)) continue;
      visited.add(current);

      // Early exit when destination is reached
      if (current === destId) break;

      // Relax neighbours
      for (const edge of adjacencyList[current] || []) {
        if (visited.has(edge.neighbor)) continue;

        const newCost = dist[current] + edge.weight;
        const newDist = distActual[current] + edge.distance;

        if (newCost < dist[edge.neighbor]) {
          dist[edge.neighbor] = newCost;
          distActual[edge.neighbor] = newDist;
          prev[edge.neighbor] = current;
          pq.push({ node: edge.neighbor, cost: newCost });
        }
      }
    }

    // Destination unreachable
    if (dist[destId] === Infinity) return null;

    // Reconstruct path
    const path = [];
    let step = destId;
    while (step) {
      path.unshift(step);
      step = prev[step];
    }

    return {
      path,
      totalDistance: Math.round(distActual[destId] * 100) / 100,
      totalWeight: Math.round(dist[destId] * 100) / 100,
    };
  }
}

module.exports = DijkstraService;
