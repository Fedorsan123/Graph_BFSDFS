import graphviz from "graphviz";
import fs from "fs/promises";

class DependencyGraph {
  constructor() {
    this.graph = new Map();
  }

  addComponent(name) {
    if (!this.graph.has(name)) this.graph.set(name, []);
  }

  addDependency(from, to) {
    this.addComponent(from);
    this.addComponent(to);
    this.graph.get(from).push(to);
  }

  getTopologicalOrder() {
    const inDegree = new Map();
    for (let node of this.graph.keys()) 
      inDegree.set(node, 0);
    for (let [node, deps] of this.graph) {
      for (let dep of deps) 
        inDegree.set(dep, inDegree.get(dep) + 1);
    }

    const queue = [];
    for (let [node, deg] of inDegree) if (deg === 0) queue.push(node);

    const order = [];
    while (queue.length) {
      const node = queue.shift();
      order.push(node);
      for (let dep of this.graph.get(node)) {
        inDegree.set(dep, inDegree.get(dep) - 1);
        if (inDegree.get(dep) === 0) queue.push(dep);
      }
    }

    return order.length === this.graph.size ? order : null;
  }

  isAcyclic() {
    return this.getTopologicalOrder() !== null;
  }

  async exportToGraphviz() {
    const g = graphviz.digraph("Dependencies");
    for (let [from, deps] of this.graph) {
      for (let to of deps) {
        g.addEdge(from, to);
      }
    }
    const dotStr = g.to_dot();
    await fs.writeFile("graph.dot", dotStr, "utf8");
    console.log("ЧТобы появился граф (он уже есть в проекте graph.png) запустите: npm run viz");
  }
}

class DependencyAnalyzer {
  constructor(graph) {
    this.graph = graph;
  }

  findDependenciesBFS(start) {
    const visited = new Set();
    const queue = [[start]];
    const levels = [];

    while (queue.length) {
      const level = queue.shift();
      const nextLevel = [];
      for (let node of level) {
        if (!visited.has(node)) {
          visited.add(node);
          const deps = this.graph.graph.get(node) || [];
          nextLevel.push(...deps);
        }
      }
      if (nextLevel.length) levels.push(nextLevel);
      if (nextLevel.length) queue.push(nextLevel);
    }
    return levels;
  }

  findDependenciesDFS(start, visited = new Set()) {
    const deps = this.graph.graph.get(start) || [];
    for (let dep of deps) {
      if (!visited.has(dep)) {
        visited.add(dep);
        this.findDependenciesDFS(dep, visited);
      }
    }
    return visited;
  }
}

//Пример
const g = new DependencyGraph();
g.addDependency("A", "B");
g.addDependency("A", "C");
g.addDependency("B", "D");
g.addDependency("C", "D");
g.addDependency("C", "E");
g.addDependency("E", "B");

console.log("Топологическая сортировка:", g.getTopologicalOrder() || "Обнаружен цикл");

const analyzer = new DependencyAnalyzer(g);
console.log("BFS для A:", analyzer.findDependenciesBFS("A"));
console.log("DFS для A:", Array.from(analyzer.findDependenciesDFS("A")));

await g.exportToGraphviz();
