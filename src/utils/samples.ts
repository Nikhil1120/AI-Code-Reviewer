// Starter snippets, one per Monaco language id. Each contains 1-2 small,
// real issues so the AI / heuristic checker has something to flag.

export const SAMPLES: Record<string, string> = {
  javascript: `// Try editing this code, then click "Review code".
function sum(nums) {
  var total = 0
  for (var i = 0; i <= nums.length; i++) {
    if (nums[i] == null) continue
    total += nums[i]
  }
  return total
}

console.log(sum([1, 2, 3, 4]))
`,

  typescript: `// Try editing this code, then click "Review code".
function average(nums: any) {
  let total: number = 0;
  for (let i = 0; i <= nums.length; i++) {
    total += nums[i];
  }
  return total / nums.length;
}

console.log(average([1, 2, 3, 4]));
`,

  python: `# Try editing this code, then click "Review code".
def find_max(items=[]):
    biggest = 0
    for i in range(len(items) + 1):
        if items[i] > biggest:
            biggest = items[i]
    return biggest


print(find_max([3, 9, 1, 7]))
`,

  java: `// Try editing this code, then click "Review code".
import java.util.ArrayList;

public class Main {
    public static int sum(ArrayList list) {
        int total = 0;
        for (int i = 0; i <= list.size(); i++) {
            total += (int) list.get(i);
        }
        return total;
    }

    public static void main(String[] args) {
        ArrayList nums = new ArrayList();
        nums.add(1);
        nums.add(2);
        nums.add(3);
        System.out.println(sum(nums));
    }
}
`,

  cpp: `// Try editing this code, then click "Review code".
#include <iostream>
using namespace std;

int sum(int* arr, int n) {
    int total = 0;
    for (int i = 0; i <= n; i++) {
        total += arr[i];
    }
    return total;
}

int main() {
    int* nums = new int[4]{1, 2, 3, 4};
    cout << sum(nums, 4) << endl;
    return 0;
}
`,
};

// Suggested filename for each language id (used for the editor pane title
// and as the default "title" when saving to history).
export const SAMPLE_FILENAMES: Record<string, string> = {
  javascript: "snippet.js",
  typescript: "snippet.ts",
  python: "snippet.py",
  java: "Main.java",
  cpp: "snippet.cpp",
};

export function getSampleFor(languageId: string): string {
  return SAMPLES[languageId] ?? SAMPLES.javascript;
}

export function getFilenameFor(languageId: string): string {
  return SAMPLE_FILENAMES[languageId] ?? "snippet.txt";
}

// True if `code` matches one of the built-in starter snippets.
// We only auto-swap when the user hasn't typed their own code.
export function isKnownSample(code: string): boolean {
  const normalized = code.replace(/\s+$/, "");
  return Object.values(SAMPLES).some(
    (s) => s.replace(/\s+$/, "") === normalized,
  );
}
