-- Manual spot-check seed for local dev, independent of the full dataset import.
-- The full dataset is loaded via ../setup/dataset.py (newfacade/LeetCodeDataset on Hugging Face).
-- Contains 26 Easy + 13 Medium problems.
-- Safe to re-run (upserts on task_id).
\c code_service

INSERT INTO problems (
  task_id, question_id, difficulty, tags, problem_description, starter_code, entry_point, input_output, prompt, test
) VALUES
-- ===================== EASY =====================
(
  'two-sum',
  1,
  'Easy',
  ARRAY['Array', 'Hash Table'],
  'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
  'class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        pass',
  'Solution().twoSum',
  '{
    "inputs": ["nums = [2,7,11,15], target = 9", "nums = [3,2,4], target = 6", "nums = [3,3], target = 6"],
    "outputs": ["[0,1]", "[1,2]", "[0,1]"]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n',
  'def check(candidate):\n    assert candidate(nums = [2,7,11,15], target = 9) == [0,1]\n    assert candidate(nums = [3,2,4], target = 6) == [1,2]\n    assert candidate(nums = [3,3], target = 6) == [0,1]'
),
(
  'valid-parentheses',
  20,
  'Easy',
  ARRAY['String', 'Stack'],
  'Given a string s containing just the characters ''('', '')'', ''{'', ''}'', ''['' and '']'', determine if the input string is valid. An input string is valid if open brackets are closed by the same type of brackets, open brackets are closed in the correct order, and every close bracket has a corresponding open bracket of the same type.',
  'class Solution:\n    def isValid(self, s: str) -> bool:\n        pass',
  'Solution().isValid',
  '{
    "inputs": ["s = \"()\"", "s = \"()[]{}\"", "s = \"(]\""],
    "outputs": ["true", "true", "false"]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def isValid(self, s: str) -> bool:\n',
  'def check(candidate):\n    assert candidate(s = "()") == True\n    assert candidate(s = "()[]{}") == True\n    assert candidate(s = "(]") == False'
),
(
  'best-time-to-buy-and-sell-stock',
  121,
  'Easy',
  ARRAY['Array', 'Dynamic Programming'],
  'You are given an array prices where prices[i] is the price of a given stock on the ith day. You want to maximize your profit by choosing a single day to buy one stock and choosing a different day in the future to sell that stock. Return the maximum profit you can achieve from this transaction. If you cannot achieve any profit, return 0.',
  'class Solution:\n    def maxProfit(self, prices: List[int]) -> int:\n        pass',
  'Solution().maxProfit',
  '{
    "inputs": ["prices = [7,1,5,3,6,4]", "prices = [7,6,4,3,1]"],
    "outputs": ["5", "0"]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def maxProfit(self, prices: List[int]) -> int:\n',
  'def check(candidate):\n    assert candidate(prices = [7,1,5,3,6,4]) == 5\n    assert candidate(prices = [7,6,4,3,1]) == 0'
),
(
  'palindrome-number',
  9,
  'Easy',
  ARRAY['Math'],
  'Given an integer x, return true if x reads the same forwards and backwards, and false otherwise.',
  'class Solution:\n    def isPalindrome(self, x: int) -> bool:\n        pass',
  'Solution().isPalindrome',
  '{
    "inputs": ["x = 121", "x = -121", "x = 10"],
    "outputs": ["true", "false", "false"]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def isPalindrome(self, x: int) -> bool:\n',
  'def check(candidate):\n    assert candidate(x = 121) == True\n    assert candidate(x = -121) == False\n    assert candidate(x = 10) == False'
),
(
  'roman-to-integer',
  13,
  'Easy',
  ARRAY['Hash Table', 'Math', 'String'],
  'Roman numerals use the symbols I (1), V (5), X (10), L (50), C (100), D (500) and M (1000). Symbols are usually written largest to smallest from left to right, except that a smaller symbol placed before a larger one is subtracted (IV = 4, IX = 9, XL = 40, XC = 90, CD = 400, CM = 900). Given a valid roman numeral string s, convert it to an integer.',
  'class Solution:\n    def romanToInt(self, s: str) -> int:\n        pass',
  'Solution().romanToInt',
  '{
    "inputs": ["s = \"III\"", "s = \"LVIII\"", "s = \"MCMXCIV\""],
    "outputs": ["3", "58", "1994"]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def romanToInt(self, s: str) -> int:\n',
  'def check(candidate):\n    assert candidate(s = "III") == 3\n    assert candidate(s = "LVIII") == 58\n    assert candidate(s = "MCMXCIV") == 1994'
),
(
  'climbing-stairs',
  70,
  'Easy',
  ARRAY['Math', 'Dynamic Programming', 'Memoization'],
  'You are climbing a staircase that takes n steps to reach the top. Each time you can climb either 1 or 2 steps. Return the number of distinct ways you can climb to the top.',
  'class Solution:\n    def climbStairs(self, n: int) -> int:\n        pass',
  'Solution().climbStairs',
  '{
    "inputs": ["n = 2", "n = 3", "n = 5"],
    "outputs": ["2", "3", "8"]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def climbStairs(self, n: int) -> int:\n',
  'def check(candidate):\n    assert candidate(n = 2) == 2\n    assert candidate(n = 3) == 3\n    assert candidate(n = 5) == 8'
),
(
  'longest-common-prefix',
  14,
  'Easy',
  ARRAY['String', 'Trie'],
  'Write a function to find the longest common prefix string amongst an array of strings strs. If there is no common prefix, return an empty string.',
  'class Solution:\n    def longestCommonPrefix(self, strs: List[str]) -> str:\n        pass',
  'Solution().longestCommonPrefix',
  '{
    "inputs": [
      "strs = [\"flower\",\"flow\",\"flight\"]",
      "strs = [\"dog\",\"racecar\",\"car\"]",
      "strs = [\"interview\",\"internet\",\"interval\"]"
    ],
    "outputs": [
      "\"fl\"",
      "\"\"",
      "\"inter\""
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def longestCommonPrefix(self, strs: List[str]) -> str:\n',
  'def check(candidate):\n    assert candidate(strs = ["flower","flow","flight"]) == "fl"\n    assert candidate(strs = ["dog","racecar","car"]) == ""\n    assert candidate(strs = ["interview","internet","interval"]) == "inter"'
),
(
  'search-insert-position',
  35,
  'Easy',
  ARRAY['Array', 'Binary Search'],
  'Given a sorted array of distinct integers nums and a target value, return the index if the target is found. If not, return the index where it would be inserted to keep the array sorted. The algorithm must run in O(log n) time.',
  'class Solution:\n    def searchInsert(self, nums: List[int], target: int) -> int:\n        pass',
  'Solution().searchInsert',
  '{
    "inputs": [
      "nums = [1,3,5,6], target = 5",
      "nums = [1,3,5,6], target = 2",
      "nums = [1,3,5,6], target = 7"
    ],
    "outputs": [
      "2",
      "1",
      "4"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def searchInsert(self, nums: List[int], target: int) -> int:\n',
  'def check(candidate):\n    assert candidate(nums = [1,3,5,6], target = 5) == 2\n    assert candidate(nums = [1,3,5,6], target = 2) == 1\n    assert candidate(nums = [1,3,5,6], target = 7) == 4'
),
(
  'length-of-last-word',
  58,
  'Easy',
  ARRAY['String'],
  'Given a string s consisting of words and spaces, return the length of the last word in the string. A word is a maximal substring of non-space characters.',
  'class Solution:\n    def lengthOfLastWord(self, s: str) -> int:\n        pass',
  'Solution().lengthOfLastWord',
  '{
    "inputs": [
      "s = \"Hello World\"",
      "s = \"   fly me   to   the moon  \"",
      "s = \"luffy is still joyboy\""
    ],
    "outputs": [
      "5",
      "4",
      "6"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def lengthOfLastWord(self, s: str) -> int:\n',
  'def check(candidate):\n    assert candidate(s = "Hello World") == 5\n    assert candidate(s = "   fly me   to   the moon  ") == 4\n    assert candidate(s = "luffy is still joyboy") == 6'
),
(
  'plus-one',
  66,
  'Easy',
  ARRAY['Array', 'Math'],
  'You are given a large integer represented as an array digits, where each element is one digit, ordered from most significant to least significant, with no leading zeros. Increment the integer by one and return the resulting array of digits.',
  'class Solution:\n    def plusOne(self, digits: List[int]) -> List[int]:\n        pass',
  'Solution().plusOne',
  '{
    "inputs": [
      "digits = [1,2,3]",
      "digits = [4,3,2,1]",
      "digits = [9]",
      "digits = [9,9]"
    ],
    "outputs": [
      "[1,2,4]",
      "[4,3,2,2]",
      "[1,0]",
      "[1,0,0]"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def plusOne(self, digits: List[int]) -> List[int]:\n',
  'def check(candidate):\n    assert candidate(digits = [1,2,3]) == [1,2,4]\n    assert candidate(digits = [4,3,2,1]) == [4,3,2,2]\n    assert candidate(digits = [9]) == [1,0]\n    assert candidate(digits = [9,9]) == [1,0,0]'
),
(
  'add-binary',
  67,
  'Easy',
  ARRAY['Math', 'String', 'Bit Manipulation'],
  'Given two binary strings a and b, return their sum as a binary string.',
  'class Solution:\n    def addBinary(self, a: str, b: str) -> str:\n        pass',
  'Solution().addBinary',
  '{
    "inputs": [
      "a = \"11\", b = \"1\"",
      "a = \"1010\", b = \"1011\"",
      "a = \"0\", b = \"0\""
    ],
    "outputs": [
      "\"100\"",
      "\"10101\"",
      "\"0\""
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def addBinary(self, a: str, b: str) -> str:\n',
  'def check(candidate):\n    assert candidate(a = "11", b = "1") == "100"\n    assert candidate(a = "1010", b = "1011") == "10101"\n    assert candidate(a = "0", b = "0") == "0"'
),
(
  'sqrtx',
  69,
  'Easy',
  ARRAY['Math', 'Binary Search'],
  'Given a non-negative integer x, return the square root of x rounded down to the nearest integer. You must not use any built-in exponent function or operator.',
  'class Solution:\n    def mySqrt(self, x: int) -> int:\n        pass',
  'Solution().mySqrt',
  '{
    "inputs": [
      "x = 4",
      "x = 8",
      "x = 0",
      "x = 2147395599"
    ],
    "outputs": [
      "2",
      "2",
      "0",
      "46339"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def mySqrt(self, x: int) -> int:\n',
  'def check(candidate):\n    assert candidate(x = 4) == 2\n    assert candidate(x = 8) == 2\n    assert candidate(x = 0) == 0\n    assert candidate(x = 2147395599) == 46339'
),
(
  'valid-palindrome',
  125,
  'Easy',
  ARRAY['Two Pointers', 'String'],
  'A phrase is a palindrome if, after converting all uppercase letters to lowercase and removing all non-alphanumeric characters, it reads the same forward and backward. Given a string s, return true if it is a palindrome, or false otherwise.',
  'class Solution:\n    def isPalindrome(self, s: str) -> bool:\n        pass',
  'Solution().isPalindrome',
  '{
    "inputs": [
      "s = \"A man, a plan, a canal: Panama\"",
      "s = \"race a car\"",
      "s = \" \""
    ],
    "outputs": [
      "true",
      "false",
      "true"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def isPalindrome(self, s: str) -> bool:\n',
  'def check(candidate):\n    assert candidate(s = "A man, a plan, a canal: Panama") == True\n    assert candidate(s = "race a car") == False\n    assert candidate(s = " ") == True'
),
(
  'single-number',
  136,
  'Easy',
  ARRAY['Array', 'Bit Manipulation'],
  'Given a non-empty array of integers nums, every element appears twice except for one. Find that single one. Your solution must run in linear time and use only constant extra space.',
  'class Solution:\n    def singleNumber(self, nums: List[int]) -> int:\n        pass',
  'Solution().singleNumber',
  '{
    "inputs": [
      "nums = [2,2,1]",
      "nums = [4,1,2,1,2]",
      "nums = [1]"
    ],
    "outputs": [
      "1",
      "4",
      "1"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def singleNumber(self, nums: List[int]) -> int:\n',
  'def check(candidate):\n    assert candidate(nums = [2,2,1]) == 1\n    assert candidate(nums = [4,1,2,1,2]) == 4\n    assert candidate(nums = [1]) == 1'
),
(
  'majority-element',
  169,
  'Easy',
  ARRAY['Array', 'Hash Table', 'Divide and Conquer', 'Sorting', 'Counting'],
  'Given an array nums of size n, return the majority element: the element that appears more than n / 2 times. You may assume the majority element always exists in the array.',
  'class Solution:\n    def majorityElement(self, nums: List[int]) -> int:\n        pass',
  'Solution().majorityElement',
  '{
    "inputs": [
      "nums = [3,2,3]",
      "nums = [2,2,1,1,1,2,2]"
    ],
    "outputs": [
      "3",
      "2"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def majorityElement(self, nums: List[int]) -> int:\n',
  'def check(candidate):\n    assert candidate(nums = [3,2,3]) == 3\n    assert candidate(nums = [2,2,1,1,1,2,2]) == 2'
),
(
  'contains-duplicate',
  217,
  'Easy',
  ARRAY['Array', 'Hash Table', 'Sorting'],
  'Given an integer array nums, return true if any value appears at least twice in the array, and return false if every element is distinct.',
  'class Solution:\n    def containsDuplicate(self, nums: List[int]) -> bool:\n        pass',
  'Solution().containsDuplicate',
  '{
    "inputs": [
      "nums = [1,2,3,1]",
      "nums = [1,2,3,4]",
      "nums = [1,1,1,3,3,4,3,2,4,2]"
    ],
    "outputs": [
      "true",
      "false",
      "true"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def containsDuplicate(self, nums: List[int]) -> bool:\n',
  'def check(candidate):\n    assert candidate(nums = [1,2,3,1]) == True\n    assert candidate(nums = [1,2,3,4]) == False\n    assert candidate(nums = [1,1,1,3,3,4,3,2,4,2]) == True'
),
(
  'valid-anagram',
  242,
  'Easy',
  ARRAY['Hash Table', 'String', 'Sorting'],
  'Given two strings s and t, return true if t is an anagram of s (uses exactly the same letters the same number of times), and false otherwise.',
  'class Solution:\n    def isAnagram(self, s: str, t: str) -> bool:\n        pass',
  'Solution().isAnagram',
  '{
    "inputs": [
      "s = \"anagram\", t = \"nagaram\"",
      "s = \"rat\", t = \"car\""
    ],
    "outputs": [
      "true",
      "false"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def isAnagram(self, s: str, t: str) -> bool:\n',
  'def check(candidate):\n    assert candidate(s = "anagram", t = "nagaram") == True\n    assert candidate(s = "rat", t = "car") == False'
),
(
  'missing-number',
  268,
  'Easy',
  ARRAY['Array', 'Hash Table', 'Math', 'Binary Search', 'Bit Manipulation', 'Sorting'],
  'Given an array nums containing n distinct numbers in the range [0, n], return the only number in the range that is missing from the array.',
  'class Solution:\n    def missingNumber(self, nums: List[int]) -> int:\n        pass',
  'Solution().missingNumber',
  '{
    "inputs": [
      "nums = [3,0,1]",
      "nums = [0,1]",
      "nums = [9,6,4,2,3,5,7,0,1]"
    ],
    "outputs": [
      "2",
      "2",
      "8"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def missingNumber(self, nums: List[int]) -> int:\n',
  'def check(candidate):\n    assert candidate(nums = [3,0,1]) == 2\n    assert candidate(nums = [0,1]) == 2\n    assert candidate(nums = [9,6,4,2,3,5,7,0,1]) == 8'
),
(
  'first-unique-character-in-a-string',
  387,
  'Easy',
  ARRAY['Hash Table', 'String', 'Queue', 'Counting'],
  'Given a string s, find the first non-repeating character in it and return its index. If it does not exist, return -1.',
  'class Solution:\n    def firstUniqChar(self, s: str) -> int:\n        pass',
  'Solution().firstUniqChar',
  '{
    "inputs": [
      "s = \"leetcode\"",
      "s = \"loveleetcode\"",
      "s = \"aabb\""
    ],
    "outputs": [
      "0",
      "2",
      "-1"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def firstUniqChar(self, s: str) -> int:\n',
  'def check(candidate):\n    assert candidate(s = "leetcode") == 0\n    assert candidate(s = "loveleetcode") == 2\n    assert candidate(s = "aabb") == -1'
),
(
  'is-subsequence',
  392,
  'Easy',
  ARRAY['Two Pointers', 'String', 'Dynamic Programming'],
  'Given two strings s and t, return true if s is a subsequence of t, or false otherwise. A subsequence is formed by deleting some (possibly none) characters from the original string without changing the relative order of the remaining characters.',
  'class Solution:\n    def isSubsequence(self, s: str, t: str) -> bool:\n        pass',
  'Solution().isSubsequence',
  '{
    "inputs": [
      "s = \"abc\", t = \"ahbgdc\"",
      "s = \"axc\", t = \"ahbgdc\"",
      "s = \"\", t = \"ahbgdc\""
    ],
    "outputs": [
      "true",
      "false",
      "true"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def isSubsequence(self, s: str, t: str) -> bool:\n',
  'def check(candidate):\n    assert candidate(s = "abc", t = "ahbgdc") == True\n    assert candidate(s = "axc", t = "ahbgdc") == False\n    assert candidate(s = "", t = "ahbgdc") == True'
),
(
  'fizz-buzz',
  412,
  'Easy',
  ARRAY['Math', 'String', 'Simulation'],
  'Given an integer n, return a string array answer (1-indexed) where answer[i] is "FizzBuzz" if i is divisible by 3 and 5, "Fizz" if i is divisible by 3, "Buzz" if i is divisible by 5, and i as a string otherwise.',
  'class Solution:\n    def fizzBuzz(self, n: int) -> List[str]:\n        pass',
  'Solution().fizzBuzz',
  '{
    "inputs": [
      "n = 3",
      "n = 5",
      "n = 15"
    ],
    "outputs": [
      "[\"1\",\"2\",\"Fizz\"]",
      "[\"1\",\"2\",\"Fizz\",\"4\",\"Buzz\"]",
      "[\"1\",\"2\",\"Fizz\",\"4\",\"Buzz\",\"Fizz\",\"7\",\"8\",\"Fizz\",\"Buzz\",\"11\",\"Fizz\",\"13\",\"14\",\"FizzBuzz\"]"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def fizzBuzz(self, n: int) -> List[str]:\n',
  'def check(candidate):\n    assert candidate(n = 3) == ["1","2","Fizz"]\n    assert candidate(n = 5) == ["1","2","Fizz","4","Buzz"]\n    assert candidate(n = 15) == ["1","2","Fizz","4","Buzz","Fizz","7","8","Fizz","Buzz","11","Fizz","13","14","FizzBuzz"]'
),
(
  'happy-number',
  202,
  'Easy',
  ARRAY['Hash Table', 'Math', 'Two Pointers'],
  'A happy number is defined by this process: starting with any positive integer, replace the number by the sum of the squares of its digits, and repeat until the number equals 1 or it loops endlessly in a cycle that does not include 1. Numbers for which the process ends in 1 are happy. Given n, return true if n is a happy number, and false if not.',
  'class Solution:\n    def isHappy(self, n: int) -> bool:\n        pass',
  'Solution().isHappy',
  '{
    "inputs": [
      "n = 19",
      "n = 2",
      "n = 7"
    ],
    "outputs": [
      "true",
      "false",
      "true"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def isHappy(self, n: int) -> bool:\n',
  'def check(candidate):\n    assert candidate(n = 19) == True\n    assert candidate(n = 2) == False\n    assert candidate(n = 7) == True'
),
(
  'number-of-1-bits',
  191,
  'Easy',
  ARRAY['Divide and Conquer', 'Bit Manipulation'],
  'Given a positive integer n, return the number of set bits (1s) in its binary representation, also known as the Hamming weight.',
  'class Solution:\n    def hammingWeight(self, n: int) -> int:\n        pass',
  'Solution().hammingWeight',
  '{
    "inputs": [
      "n = 11",
      "n = 128",
      "n = 2147483645"
    ],
    "outputs": [
      "3",
      "1",
      "30"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def hammingWeight(self, n: int) -> int:\n',
  'def check(candidate):\n    assert candidate(n = 11) == 3\n    assert candidate(n = 128) == 1\n    assert candidate(n = 2147483645) == 30'
),
(
  'power-of-two',
  231,
  'Easy',
  ARRAY['Math', 'Bit Manipulation', 'Recursion'],
  'Given an integer n, return true if it is a power of two, and false otherwise. An integer n is a power of two if there exists an integer x such that n == 2^x.',
  'class Solution:\n    def isPowerOfTwo(self, n: int) -> bool:\n        pass',
  'Solution().isPowerOfTwo',
  '{
    "inputs": [
      "n = 1",
      "n = 16",
      "n = 3",
      "n = 0"
    ],
    "outputs": [
      "true",
      "true",
      "false",
      "false"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def isPowerOfTwo(self, n: int) -> bool:\n',
  'def check(candidate):\n    assert candidate(n = 1) == True\n    assert candidate(n = 16) == True\n    assert candidate(n = 3) == False\n    assert candidate(n = 0) == False'
),
(
  'isomorphic-strings',
  205,
  'Easy',
  ARRAY['Hash Table', 'String'],
  'Given two strings s and t, determine if they are isomorphic. Two strings are isomorphic if the characters in s can be replaced to get t, where every occurrence of a character is replaced by the same character, no two characters map to the same character, and order is preserved.',
  'class Solution:\n    def isIsomorphic(self, s: str, t: str) -> bool:\n        pass',
  'Solution().isIsomorphic',
  '{
    "inputs": [
      "s = \"egg\", t = \"add\"",
      "s = \"foo\", t = \"bar\"",
      "s = \"paper\", t = \"title\"",
      "s = \"badc\", t = \"baba\""
    ],
    "outputs": [
      "true",
      "false",
      "true",
      "false"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def isIsomorphic(self, s: str, t: str) -> bool:\n',
  'def check(candidate):\n    assert candidate(s = "egg", t = "add") == True\n    assert candidate(s = "foo", t = "bar") == False\n    assert candidate(s = "paper", t = "title") == True\n    assert candidate(s = "badc", t = "baba") == False'
),
(
  'ransom-note',
  383,
  'Easy',
  ARRAY['Hash Table', 'String', 'Counting'],
  'Given two strings ransomNote and magazine, return true if ransomNote can be constructed using the letters from magazine, and false otherwise. Each letter in magazine can only be used once.',
  'class Solution:\n    def canConstruct(self, ransomNote: str, magazine: str) -> bool:\n        pass',
  'Solution().canConstruct',
  '{
    "inputs": [
      "ransomNote = \"a\", magazine = \"b\"",
      "ransomNote = \"aa\", magazine = \"ab\"",
      "ransomNote = \"aa\", magazine = \"aab\""
    ],
    "outputs": [
      "false",
      "false",
      "true"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def canConstruct(self, ransomNote: str, magazine: str) -> bool:\n',
  'def check(candidate):\n    assert candidate(ransomNote = "a", magazine = "b") == False\n    assert candidate(ransomNote = "aa", magazine = "ab") == False\n    assert candidate(ransomNote = "aa", magazine = "aab") == True'
),
-- ===================== MEDIUM =====================
(
  'longest-substring-without-repeating-characters',
  3,
  'Medium',
  ARRAY['Hash Table', 'String', 'Sliding Window'],
  'Given a string s, return the length of the longest substring that contains no repeated characters.',
  'class Solution:\n    def lengthOfLongestSubstring(self, s: str) -> int:\n        pass',
  'Solution().lengthOfLongestSubstring',
  '{
    "inputs": ["s = \"abcabcbb\"", "s = \"bbbbb\"", "s = \"pwwkew\""],
    "outputs": ["3", "1", "3"]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def lengthOfLongestSubstring(self, s: str) -> int:\n',
  'def check(candidate):\n    assert candidate(s = "abcabcbb") == 3\n    assert candidate(s = "bbbbb") == 1\n    assert candidate(s = "pwwkew") == 3'
),
(
  'container-with-most-water',
  11,
  'Medium',
  ARRAY['Array', 'Two Pointers', 'Greedy'],
  'You are given an integer array height of length n, where height[i] is the height of a vertical line drawn at position i. Choose two lines that, together with the x-axis, form a container holding the most water. Return the maximum amount of water the container can store. The container may not be slanted.',
  'class Solution:\n    def maxArea(self, height: List[int]) -> int:\n        pass',
  'Solution().maxArea',
  '{
    "inputs": ["height = [1,8,6,2,5,4,8,3,7]", "height = [1,1]"],
    "outputs": ["49", "1"]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def maxArea(self, height: List[int]) -> int:\n',
  'def check(candidate):\n    assert candidate(height = [1,8,6,2,5,4,8,3,7]) == 49\n    assert candidate(height = [1,1]) == 1'
),
(
  'product-of-array-except-self',
  238,
  'Medium',
  ARRAY['Array', 'Prefix Sum'],
  'Given an integer array nums, return an array answer where answer[i] is the product of every element of nums except nums[i]. The algorithm must run in O(n) time without using division.',
  'class Solution:\n    def productExceptSelf(self, nums: List[int]) -> List[int]:\n        pass',
  'Solution().productExceptSelf',
  '{
    "inputs": ["nums = [1,2,3,4]", "nums = [-1,1,0,-3,3]"],
    "outputs": ["[24,12,8,6]", "[0,0,9,0,0]"]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def productExceptSelf(self, nums: List[int]) -> List[int]:\n',
  'def check(candidate):\n    assert candidate(nums = [1,2,3,4]) == [24,12,8,6]\n    assert candidate(nums = [-1,1,0,-3,3]) == [0,0,9,0,0]'
),
(
  'maximum-subarray',
  53,
  'Medium',
  ARRAY['Array', 'Divide and Conquer', 'Dynamic Programming'],
  'Given an integer array nums, find the contiguous subarray with the largest sum and return that sum.',
  'class Solution:\n    def maxSubArray(self, nums: List[int]) -> int:\n        pass',
  'Solution().maxSubArray',
  '{
    "inputs": [
      "nums = [-2,1,-3,4,-1,2,1,-5,4]",
      "nums = [1]",
      "nums = [5,4,-1,7,8]",
      "nums = [-3,-1,-2]"
    ],
    "outputs": [
      "6",
      "1",
      "23",
      "-1"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def maxSubArray(self, nums: List[int]) -> int:\n',
  'def check(candidate):\n    assert candidate(nums = [-2,1,-3,4,-1,2,1,-5,4]) == 6\n    assert candidate(nums = [1]) == 1\n    assert candidate(nums = [5,4,-1,7,8]) == 23\n    assert candidate(nums = [-3,-1,-2]) == -1'
),
(
  'jump-game',
  55,
  'Medium',
  ARRAY['Array', 'Dynamic Programming', 'Greedy'],
  'You are given an integer array nums. You start at the first index, and each element is the maximum jump length from that position. Return true if you can reach the last index, or false otherwise.',
  'class Solution:\n    def canJump(self, nums: List[int]) -> bool:\n        pass',
  'Solution().canJump',
  '{
    "inputs": [
      "nums = [2,3,1,1,4]",
      "nums = [3,2,1,0,4]",
      "nums = [0]"
    ],
    "outputs": [
      "true",
      "false",
      "true"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def canJump(self, nums: List[int]) -> bool:\n',
  'def check(candidate):\n    assert candidate(nums = [2,3,1,1,4]) == True\n    assert candidate(nums = [3,2,1,0,4]) == False\n    assert candidate(nums = [0]) == True'
),
(
  'unique-paths',
  62,
  'Medium',
  ARRAY['Math', 'Dynamic Programming', 'Combinatorics'],
  'A robot is on an m x n grid, starting at the top-left corner. It can only move down or right. Return the number of unique paths it can take to reach the bottom-right corner.',
  'class Solution:\n    def uniquePaths(self, m: int, n: int) -> int:\n        pass',
  'Solution().uniquePaths',
  '{
    "inputs": [
      "m = 3, n = 7",
      "m = 3, n = 2",
      "m = 1, n = 1"
    ],
    "outputs": [
      "28",
      "3",
      "1"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def uniquePaths(self, m: int, n: int) -> int:\n',
  'def check(candidate):\n    assert candidate(m = 3, n = 7) == 28\n    assert candidate(m = 3, n = 2) == 3\n    assert candidate(m = 1, n = 1) == 1'
),
(
  'house-robber',
  198,
  'Medium',
  ARRAY['Array', 'Dynamic Programming'],
  'You are a robber planning to rob houses along a street, where nums[i] is the amount of money in house i. Adjacent houses have connected security systems, so you cannot rob two adjacent houses on the same night. Return the maximum amount of money you can rob.',
  'class Solution:\n    def rob(self, nums: List[int]) -> int:\n        pass',
  'Solution().rob',
  '{
    "inputs": [
      "nums = [1,2,3,1]",
      "nums = [2,7,9,3,1]",
      "nums = [2,1,1,2]"
    ],
    "outputs": [
      "4",
      "12",
      "4"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def rob(self, nums: List[int]) -> int:\n',
  'def check(candidate):\n    assert candidate(nums = [1,2,3,1]) == 4\n    assert candidate(nums = [2,7,9,3,1]) == 12\n    assert candidate(nums = [2,1,1,2]) == 4'
),
(
  'coin-change',
  322,
  'Medium',
  ARRAY['Breadth-First Search', 'Array', 'Dynamic Programming'],
  'You are given an integer array coins of different denominations and an integer amount. Return the fewest number of coins needed to make up that amount, or -1 if it cannot be made up by any combination. You have an unlimited supply of each coin.',
  'class Solution:\n    def coinChange(self, coins: List[int], amount: int) -> int:\n        pass',
  'Solution().coinChange',
  '{
    "inputs": [
      "coins = [1,2,5], amount = 11",
      "coins = [2], amount = 3",
      "coins = [1], amount = 0"
    ],
    "outputs": [
      "3",
      "-1",
      "0"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def coinChange(self, coins: List[int], amount: int) -> int:\n',
  'def check(candidate):\n    assert candidate(coins = [1,2,5], amount = 11) == 3\n    assert candidate(coins = [2], amount = 3) == -1\n    assert candidate(coins = [1], amount = 0) == 0'
),
(
  'longest-increasing-subsequence',
  300,
  'Medium',
  ARRAY['Array', 'Binary Search', 'Dynamic Programming'],
  'Given an integer array nums, return the length of the longest strictly increasing subsequence.',
  'class Solution:\n    def lengthOfLIS(self, nums: List[int]) -> int:\n        pass',
  'Solution().lengthOfLIS',
  '{
    "inputs": [
      "nums = [10,9,2,5,3,7,101,18]",
      "nums = [0,1,0,3,2,3]",
      "nums = [7,7,7,7,7,7,7]"
    ],
    "outputs": [
      "4",
      "4",
      "1"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def lengthOfLIS(self, nums: List[int]) -> int:\n',
  'def check(candidate):\n    assert candidate(nums = [10,9,2,5,3,7,101,18]) == 4\n    assert candidate(nums = [0,1,0,3,2,3]) == 4\n    assert candidate(nums = [7,7,7,7,7,7,7]) == 1'
),
(
  'search-in-rotated-sorted-array',
  33,
  'Medium',
  ARRAY['Array', 'Binary Search'],
  'An integer array nums sorted in ascending order with distinct values has possibly been rotated at an unknown pivot. Given the rotated array nums and an integer target, return the index of target if it is in nums, or -1 if it is not. The algorithm must run in O(log n) time.',
  'class Solution:\n    def search(self, nums: List[int], target: int) -> int:\n        pass',
  'Solution().search',
  '{
    "inputs": [
      "nums = [4,5,6,7,0,1,2], target = 0",
      "nums = [4,5,6,7,0,1,2], target = 3",
      "nums = [1], target = 0"
    ],
    "outputs": [
      "4",
      "-1",
      "-1"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def search(self, nums: List[int], target: int) -> int:\n',
  'def check(candidate):\n    assert candidate(nums = [4,5,6,7,0,1,2], target = 0) == 4\n    assert candidate(nums = [4,5,6,7,0,1,2], target = 3) == -1\n    assert candidate(nums = [1], target = 0) == -1'
),
(
  'maximum-product-subarray',
  152,
  'Medium',
  ARRAY['Array', 'Dynamic Programming'],
  'Given an integer array nums, find a contiguous non-empty subarray that has the largest product, and return the product.',
  'class Solution:\n    def maxProduct(self, nums: List[int]) -> int:\n        pass',
  'Solution().maxProduct',
  '{
    "inputs": [
      "nums = [2,3,-2,4]",
      "nums = [-2,0,-1]",
      "nums = [-2,3,-4]"
    ],
    "outputs": [
      "6",
      "0",
      "24"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def maxProduct(self, nums: List[int]) -> int:\n',
  'def check(candidate):\n    assert candidate(nums = [2,3,-2,4]) == 6\n    assert candidate(nums = [-2,0,-1]) == 0\n    assert candidate(nums = [-2,3,-4]) == 24'
),
(
  'subarray-sum-equals-k',
  560,
  'Medium',
  ARRAY['Array', 'Hash Table', 'Prefix Sum'],
  'Given an array of integers nums and an integer k, return the total number of contiguous non-empty subarrays whose sum equals k.',
  'class Solution:\n    def subarraySum(self, nums: List[int], k: int) -> int:\n        pass',
  'Solution().subarraySum',
  '{
    "inputs": [
      "nums = [1,1,1], k = 2",
      "nums = [1,2,3], k = 3",
      "nums = [1,-1,0], k = 0"
    ],
    "outputs": [
      "2",
      "2",
      "3"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def subarraySum(self, nums: List[int], k: int) -> int:\n',
  'def check(candidate):\n    assert candidate(nums = [1,1,1], k = 2) == 2\n    assert candidate(nums = [1,2,3], k = 3) == 2\n    assert candidate(nums = [1,-1,0], k = 0) == 3'
),
(
  'daily-temperatures',
  739,
  'Medium',
  ARRAY['Stack', 'Array', 'Monotonic Stack'],
  'Given an array of integers temperatures representing daily temperatures, return an array answer where answer[i] is the number of days you have to wait after day i to get a warmer temperature. If there is no future day that is warmer, answer[i] is 0.',
  'class Solution:\n    def dailyTemperatures(self, temperatures: List[int]) -> List[int]:\n        pass',
  'Solution().dailyTemperatures',
  '{
    "inputs": [
      "temperatures = [73,74,75,71,69,72,76,73]",
      "temperatures = [30,40,50,60]",
      "temperatures = [30,60,90]"
    ],
    "outputs": [
      "[1,1,4,2,1,1,0,0]",
      "[1,1,1,0]",
      "[1,1,0]"
    ]
  }'::jsonb,
  'from typing import List, Optional, Dict, Tuple\nimport math\nimport heapq\nimport collections\nfrom collections import defaultdict, Counter, deque\n\nclass Solution:\n    def dailyTemperatures(self, temperatures: List[int]) -> List[int]:\n',
  'def check(candidate):\n    assert candidate(temperatures = [73,74,75,71,69,72,76,73]) == [1,1,4,2,1,1,0,0]\n    assert candidate(temperatures = [30,40,50,60]) == [1,1,1,0]\n    assert candidate(temperatures = [30,60,90]) == [1,1,0]'
)
ON CONFLICT (task_id) DO UPDATE SET
  question_id = EXCLUDED.question_id,
  difficulty = EXCLUDED.difficulty,
  tags = EXCLUDED.tags,
  problem_description = EXCLUDED.problem_description,
  starter_code = EXCLUDED.starter_code,
  entry_point = EXCLUDED.entry_point,
  input_output = EXCLUDED.input_output,
  prompt = EXCLUDED.prompt,
  test = EXCLUDED.test;