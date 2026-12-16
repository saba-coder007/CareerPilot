import cfg from '../config/theme.json' with {type:'json'}
import {questionWindow} from './daily.js'

// Each rung has a subject and a difficulty target. Within a group the answers
// are related alternatives, e.g. sorting algorithms or classification metrics.
const levels=[
  ['basics'],
  ['web','1 2 3 4 5 6 7 8 9 10','21 22 23 24 25 26 27 28 29 30 31 32 33'],
  ['code','1 2 3 4 5 9 10 11 12 21 22 23 24','6 7 8 19 20 27','14 15 34 35 36','16 17 18 2 3','28 29 30 83'],
  ['ml','1 2 3 20 34','4 5 6 12','8 9 10 11 12','13 14 15 16','17 18 19 40 43'],
  ['sql','1 2 3 4 5 6 7 8 9 27 28 36 37','10 11 12 7 8 9','14 15 16 17 18 19 20','22 23 24 25 26','29 30 31 34 35 52'],
  ['algo','1 2 3 4 5 6 7 8','9 10 11 12 13 14 15','18 19 20 21 22','23 24 25 26 27','28 29 30 31 32','41 49 50 51 52','42 43 44 45 46'],
  ['systems'],
  ['code','43 44 45 35 36','49 50 51 52 53 54 55','57 58 59 60 61 62 63 64 65','66 67 68 69 70 71 72 73','74 75 76 77 78 81 84','85 86 87 88 89 90','91 92 93 94'],
  ['ml','22 23 24 25 26','27 28 29 30 31 32','35 36 37 38 39','41 42 43 44 40','45 46 47 48','49 50 51 52 53','56 57 58 59 60','61 62 63 64 65 66'],
  ['sql','38 39 40 41 42','44 45 46 47','48 49 50 51','53 54 55 56 57','58 59 60 61','65 66 67 64','68 69 70 73 75','71 72 73 74','76 77 78 80 81','83 84 85 86','89 90 91 92','93 94 95 89','96 97 98 99','102 103 104 105'],
  ['ml','67 68 69 70 71','72 75 76 82','73 74 65 66','77 78 79 80 81','85 86 87 88 89','90 91 92 93 94 95','96 97 98 99 100 101 102 103 104 105'],
  ['algo','53 54 55 56 57 58','59 60 61 62','63 65 66 67 68','70 71 72 73','74 75 86 87','77 78 79 80 81','83 84 85 88','89 90 91 92 93 94','96 97 98 99 100 101 102 103 104 105'],
  ['theory'],
  ['ai']
]

// Dedicated levels for hardware, operating systems, theory and applied AI.
// Each entry contains a prompt, the key, three distractors and a short lesson.
const extra={
  basics:[
    ['Which part of a computer executes program instructions?','CPU','SSD','Monitor','Keyboard','The CPU fetches and executes instructions from memory.'],
    ['How many different values can one bit hold?','2','4','8','16','A bit stores either 0 or 1.'],
    ['Which component normally loses its contents when power goes off?','RAM','SSD','Hard drive','DVD','Ordinary RAM needs power to retain its contents.'],
    ['Which device converts printed pages into digital images?','Scanner','Printer','Speaker','Projector','A scanner captures light reflected from the page to build an image.'],
    ['Which digits does binary use?','0 and 1','1 and 2','0 through 7','0 through 9','Binary is base two, so each position holds one of two digits.'],
    ['What is a set of step-by-step instructions for solving a problem?','Algorithm','Pixel','Folder','Bit','An algorithm describes how to get from an input to a solution.'],
    ['Which is an operating system?','Linux','HTML','Python','JPEG','Linux systems manage hardware and provide services for applications.'],
    ['How many bits make up a standard byte?','8','2','10','16','Eight binary digits form a byte, giving 256 possible patterns.'],
    ['Which unit describes the smallest addressable picture element on a display?','Pixel','Byte','Frame','Hertz','A digital image forms a grid of pixels, each carrying color information.'],
    ['Which device keeps files when a laptop shuts down?','SSD','CPU cache','RAM','Register','Solid-state drives use nonvolatile storage that retains data without power.'],
    ['Which file format commonly stores a photograph?','JPEG','CSV','WAV','TXT','JPEG compresses images and is often used for photos.'],
    ['What is a bug in a program?','A defect','A backup','A folder','A keyboard shortcut','A bug is a flaw that can cause unexpected behavior.']
  ],
  systems:[
    ['Which OS component decides which ready thread gets CPU time next?','Scheduler','Linker','File system','Compiler','The scheduler selects a runnable thread according to its scheduling policy.'],
    ['What happens when a process accesses a valid page that is currently on disk?','Page fault','Cache hit','Deadlock','Stack overflow','A page fault lets the operating system load the missing page before retrying the access.'],
    ['What does a CPU cache exploit when a loop repeatedly reads one variable?','Temporal locality','Spatial locality','Parallelism','Fragmentation','Temporal locality means a recently accessed item is likely to be accessed again soon.'],
    ['Which network service maps a host name to an IP address?','DNS','DHCP','SMTP','NTP','A DNS resolver looks up address records for the host name.'],
    ['Which protocol delivers an ordered, reliable byte stream over IP?','TCP','UDP','ICMP','ARP','TCP uses sequence numbers and retransmission to recover missing data and preserve order.'],
    ['Which technique verifies that a downloaded file matches a trusted reference digest?','Hash comparison','Compression','Base64 encoding','Defragmentation','Computing and comparing a cryptographic hash checks whether the bytes have changed.'],
    ['Which pipeline stage usually combines compiled object files into an executable?','Linking','Parsing','Tokenization','Scheduling','The linker resolves references between object files and combines them.'],
    ['Which mechanism lets an application request a service from the OS kernel?','System call','Macro','Cache line','Type cast','A system call provides a controlled entry point into the kernel.'],
    ['Which resource do threads in one process normally share?','Heap','Call stack','Program counter','CPU registers','Threads share the process address space but maintain separate execution state and stacks.'],
    ['Which policy evicts the cache entry unused for the longest time?','LRU','FIFO','LFU','Random replacement','Least recently used tracks the last access time of each entry.'],
    ['Which device normally forwards packets between two IP networks?','Router','Repeater','Hub','Network cable','A router uses destination addresses and a routing table to choose the next hop.'],
    ['Which representation is commonly used for signed integers on modern CPUs?','Two’s complement','UTF-8','Gray code','Floating point','Two’s complement represents negative integers by inverting the bits and adding one.']
  ],
  theory:[
    ['A connected undirected graph has 20 vertices and 19 edges. What must it be?','A tree','A complete graph','A cycle','A disconnected forest','A connected graph with n vertices and n − 1 edges has no cycles, so it is a tree.'],
    ['A replicated store has 7 nodes. Writes require 4 acknowledgments. What is the smallest read quorum guaranteed to overlap every write quorum?','4','2','3','1','The two quorum sizes must add to more than 7, so 4 readers are required.'],
    ['A dynamic array doubles its capacity when full. What is the amortized cost of appending one item?','O(1)','O(log n)','O(n)','O(n²)','With geometric growth, total copying over n appends is O(n), giving constant amortized work per append.'],
    ['What is the tight bound for T(n) = 2T(n/2) + n with constant base cost?','Θ(n log n)','Θ(n)','Θ(log n)','Θ(n²)','Each recursion level costs n in total and there are logarithmically many levels.'],
    ['In a distributed system during a network partition, which two guarantees cannot both be ensured under CAP?','Linearizability and availability','Durability and isolation','Atomicity and durability','Throughput and compression','A node cut off from its peers may need to refuse a request to avoid returning stale data.'],
    ['A 32-bit virtual address uses 4 KiB pages. How many bits identify the virtual page?','20','12','16','24','The 4096-byte page needs 12 offset bits, leaving 32 − 12 = 20 page bits.'],
    ['Which language requires more memory than a finite automaton can provide?','Balanced parentheses of arbitrary depth','Even numbers of zeros','Strings ending in 01','Strings containing abc','Recognizing unbounded nesting requires tracking an unbounded count or stack.'],
    ['A parallel program spends 20% of its original runtime in strictly serial work. What is its limiting speedup?','5×','4×','10×','20×','By Amdahl’s law the serial fraction sets the upper bound at 1 / 0.2 = 5.'],
    ['A B-tree can hold at most 8 children per node. How many leaves can it have at depth 3 if the root is depth 0?','512','24','64','4096','Each level multiplies the maximum node count by eight, so 8³ = 512.'],
    ['A system requires a strict majority of 9 replicas for commits. How many unavailable replicas can it tolerate?','4','3','5','6','A majority requires five live replicas, leaving four that can be unavailable.'],
    ['For a comparison sort of n distinct keys, what lower bound follows from the n! possible orders?','Ω(n log n)','Ω(n²)','Ω(2ⁿ)','Ω(n³)','A binary decision tree needs at least log₂(n!) comparisons in the worst case, which grows as n log n.'],
    ['A directed acyclic graph has two distinct vertices with zero incoming edges. What follows about its topological order?','It is not unique','There is no valid order','It is unique','It must contain a cycle','Either source can be chosen first and the remaining acyclic graph can still be ordered.']
  ],
  ai:[
    ['A classifier finds 72 true positives, 18 false positives and 8 false negatives. What is its F1 score to two decimals?','0.85','0.80','0.90','0.72','F1 = 2TP / (2TP + FP + FN), so 144 / 170 rounds to 0.85.'],
    ['A dense layer maps 64 inputs to 10 outputs with one bias per output. How many trainable parameters does it have?','650','640','704','74','There are 64 × 10 weights and 10 biases, giving 650 parameters.'],
    ['In full self-attention, doubling sequence length at fixed head size multiplies the number of pairwise attention scores by what factor?','4×','2×','8×','1×','Every token attends to every token, so the score matrix grows from n² to (2n)² entries.'],
    ['A binary classifier assigns probability 0.25 to the true class. What is its negative log likelihood in bits?','2','0.25','0.75','4','The loss is −log₂(0.25), which equals 2 bits.'],
    ['A single 3 × 3 convolution uses stride 2 and no padding on a 31 × 31 input. What is the spatial output size?','15 × 15','14 × 14','16 × 16','29 × 29','Each dimension is floor((31 − 3) / 2) + 1 = 15.'],
    ['A model uses softmax on logits [2, 3, 4]. What happens to the probabilities if 100 is added to every logit?','They stay the same','They become uniform','They double','The largest becomes 1','The common exponential factor cancels between numerator and denominator.'],
    ['A classifier has 90% sensitivity and 90% specificity. If 10% of samples are positive, what fraction of predicted positives are true positives?','50%','90%','81%','10%','Among 100 samples, expect 9 true positives and 9 false positives. Precision is 9 out of 18.'],
    ['For loss L(w) = (w − 3)², one gradient descent step starts at w = 1 with learning rate 0.25. What is the new w?','2','0','1.5','3','The derivative at 1 is −4, so the update is 1 − 0.25 × (−4) = 2.'],
    ['A batch of 32 sequences has 128 tokens each. With 8 attention heads, what shape is the full self-attention score tensor before softmax, using batch-first and heads second?','32 × 8 × 128 × 128','32 × 128 × 8','8 × 32 × 128','32 × 8 × 128 × 8','Each batch item and head has a separate token-by-token matrix with 128 rows and 128 columns.'],
    ['A two-class decision tree node has equal class frequencies. What is its Gini impurity?','0.5','1','0','0.25','Gini impurity is 1 minus the sum of squared class probabilities, so 1 − 0.25 − 0.25 = 0.5.'],
    ['A discounted return has rewards 4, 2 and 8 at steps 0, 1 and 2. With discount 0.5, what is the return?','7','14','6','8','Discount each reward by its step, giving 4 + 0.5 × 2 + 0.25 × 8 = 7.'],
    ['A 3 × 3 convolution has 3 input channels, 16 output channels and one bias per output channel. How many parameters does it learn?','448','432','160','144','Each of 16 filters has 27 weights and one bias, giving 16 × 28 = 448.']
  ]
}

export function challengeBank(drills) {
  const byId=new Map(drills.map(q=>[q.id,q]))
  const assigned=new Set()
  return levels.flatMap(([topic,...groups],index)=>{
    const level=index+1
    const make=(id,prompt,text,others,note)=>({
      id:'cs-'+id,topic,level,prompt,choices:[text,...others],
      answers:[{text,note,aliases:[],tier:cfg.dailyTier.id}]
    })
    if(extra[topic]) return extra[topic].map(([prompt,text,b,c,d,note],i)=>
      make(topic+'-'+i,prompt,text,[b,c,d],note))
    const cards=[]
    for(const group of groups) {
      const pool=group.split(' ').map(n=>byId.get('drill-'+topic+'-'+n.padStart(3,'0')))
      pool.forEach((q,i)=>{
        if(assigned.has(q.id)) return
        assigned.add(q.id)
        const others=[1,2,3].map(k=>pool[(i+k)%pool.length].answers[0].text)
        const {text,note}=q.answers[0]
        cards.push(make(q.id,q.prompt,text,others,note))
      })
    }
    return cards
  })
}

export function dailyRoute(bank,now) {
  const window=questionWindow(now)
  return Array.from({length:cfg.dailyRounds},(_,i)=>{
    const pool=bank.filter(q=>q.level===i+1)
    if(!pool.length) throw Error('shortBank')
    return pool[((window+i*17)%pool.length+pool.length)%pool.length].id
  })
}
