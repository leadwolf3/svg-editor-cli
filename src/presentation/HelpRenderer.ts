export class HelpRenderer {
  public render(): string[] {
    return [
      "Document: init [w] [h] | read <file.svg> | save [file.svg] | canvas [w] [h]",
      "Create:   create <rect|circle|ellipse|line|text|g> <id> [params...] [in <containerId>]",
      "Edit:     delete <id> | move <id> <dx> <dy> | scale <id> <factor> | set <id> <attr> <value>",
      "Group:    group <newGid> <id1> <id2>... | ungroup <gid> | addto <gid> <id>",
      "Order:    front <id> | back <id>",
      "Display:  tree [id] | show <id> | help",
      "History:  undo | redo",
    ];
  }
}

