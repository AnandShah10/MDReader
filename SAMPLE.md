# MD Reader Sample Document

This file demonstrates various Markdown elements and code languages. Open it with **MD Reader: Preview Active File** (eye icon) *or* **MD Reader: Open Full Render** (book icon in title bar / context menu / Command Palette) to test:

- Real-time live updates (debounced 150ms)
- Syntax highlighting with Highlight.js (many languages)
- Local + remote images
- GFM task lists, tables, strikethrough
- Dark theme support (follows VS Code theme)
- Scroll position preserved on live update

---

**Tip**: Edit this file while a panel is open to see live updates. Switch VS Code between light and dark themes to verify styling.

## Headings

# H1 Heading
## H2 Heading
### H3 Heading
#### H4 Heading
##### H5 Heading
###### H6 Heading

## Text Formatting

**Bold text**, *italic text*, ***bold italic***, ~~strikethrough~~.

Inline `code` example. `const example = "with syntax highlighting";`

> This is a blockquote. It can span multiple lines
> and is styled with a left border.

## Lists

### Unordered List
- Item 1
  - Nested item
- Item 2
- Item 3 with **formatting**

### Ordered List
1. First item
2. Second item
   1. Nested
3. Third item

### Task List (GFM)
- [x] Completed task
- [ ] Open task
- [ ] Another task

## Code Blocks with Syntax Highlighting

### JavaScript
```javascript
function greet(name) {
  console.log(`Hello, ${name}!`);
  return {
    message: "Welcome to MD Reader",
    version: "0.0.8"
  };
}
greet("Developer");
```

### TypeScript
```typescript
interface User {
  id: number;
  name: string;
  isActive: boolean;
}

const user: User = {
  id: 1,
  name: "Anand Shah",
  isActive: true
};

const getUser = (id: number): Promise<User> => {
  return Promise.resolve(user);
};
```

### Python
```python
def fibonacci(n: int) -> list[int]:
    """Generate Fibonacci sequence up to n."""
    a, b = 0, 1
    result = []
    while a <= n:
        result.append(a)
        a, b = b, a + b
    return result

print(fibonacci(100))
```

### Java
```java
public class HelloWorld {
    public static void main(String[] args) {
        System.out.println("MD Reader supports Java syntax highlighting!");
        for (int i = 0; i < 5; i++) {
            System.out.println("Count: " + i);
        }
    }
}
```

### C# / CSharp
```csharp
using System;

public class Program {
    public static void Main() {
        Console.WriteLine("Hello from C# in MD Reader Preview!");
        var numbers = new[] { 1, 2, 3, 4, 5 };
        Console.WriteLine(string.Join(", ", numbers));
    }
}
```

### C++
```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> nums = {10, 20, 30};
    for (auto& n : nums) {
        std::cout << "Value: " << n << std::endl;
    }
    return 0;
}
```

### Go
```go
package main
import "fmt"

func main() {
    languages := []string{"Go", "Rust", "Python"}
    for _, lang := range languages {
        fmt.Printf("Highlight.js supports %s!\n", lang)
    }
}
```

### Rust
```rust
fn main() {
    let message = "Rust syntax highlighting works great!";
    println!("{}", message);
    
    let numbers: Vec<i32> = vec![1, 2, 3, 4, 5];
    let sum: i32 = numbers.iter().sum();
    println!("Sum: {}", sum);
}
```

### SQL
```sql
SELECT 
    u.name, 
    COUNT(o.id) as order_count
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
WHERE u.created_at > '2024-01-01'
GROUP BY u.name
HAVING COUNT(o.id) > 5
ORDER BY order_count DESC;
```

### Bash / Shell
```bash
#!/bin/bash
echo "MD Reader Preview - Syntax Highlighting Demo"
for file in *.md; do
  echo "Processing: $file"
  cat "$file" | wc -l
done
echo "✅ Done!"
```

### JSON
```json
{
  "extension": "mdreader",
  "version": "0.0.8",
  "features": {
    "syntaxHighlighting": true,
    "localImages": true,
    "darkTheme": true,
    "livePreview": true,
    "scrollRestoration": true
  },
  "languages": ["javascript", "python", "rust", "sql", "css", "dockerfile"],
  "author": "Anand Shah"
}
```

### YAML
```yaml
extension:
  name: MD Reader
  version: 0.0.8
  publisher: AnandShah
features:
  - real-time-preview
  - syntax-highlighting
  - local-images
  - dark-theme
  - scroll-restoration
languages:
  - javascript
  - typescript
  - python
  - java
  - cpp
  - go
  - rust
  - css
  - dockerfile
settings:
  theme: auto
  csp: strict
```

### CSS
```css
.markdown-body {
  max-width: 980px;
  margin: 0 auto;
  color: #24292e;
}
```

### Dockerfile
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
CMD ["node", "out/extension.js"]
```

### XML / HTML
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project>
  <metadata>
    <name>MD Reader</name>
    <version>0.0.8</version>
    <author>Anand Shah</author>
  </metadata>
  <features>
    <feature type="preview">Live Markdown Rendering</feature>
    <feature type="highlighting">Highlight.js Integration</feature>
  </features>
</project>
```

### Markdown (self-reference)
```markdown
# Nested Markdown Example

**This code block is itself highlighted as Markdown!**

- List item
- [Link](https://github.com/AnandShah10/MDReader)
```

## Tables

| Feature                    | Status     | Notes                                      |
|----------------------------|------------|--------------------------------------------|
| Real-time Preview          | ✅ Done    | Debounced updates (150ms) for both modes  |
| Syntax Highlighting        | ✅ Done    | HLJS with 20+ languages + auto-detect     |
| Local Images               | ✅ Done    | Relative + workspace paths via asWebviewUri |
| Dark Theme                 | ✅ Done    | Follows VS Code light/dark/high-contrast  |
| Scroll Restoration         | ✅ Done    | Preserves position on live update         |
| GFM Task Lists & Tables    | ✅ Done    | Enabled via marked gfm option             |
| Editor Icons & Menus       | ✅ Done    | Eye for preview, book for full render     |

## Links and Images

- [GitHub Repository](https://github.com/AnandShah10/MDReader)
- [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=AnandShah.mdreader)

### Remote image (HTTPS)
![Placeholder Image](https://via.placeholder.com/600x200?text=MD+Reader+Preview+Image)

### Local image examples
Place an image next to this file (e.g. `logo.png`) and use:

```markdown
![Local logo](./logo.png)
![In subfolder](images/screenshot.png)
```

Extension icon (from extension media — may only resolve if path is under allowed roots):

![Extension icon](media/icon.png)

---

*Test file for MD Reader v0.0.8. Open with either preview or full render. Edit while panels are open to see live updates, syntax highlighting, and scroll restoration.*

**Try editing a code block above and watch the corresponding panel update without jumping scroll position!**
