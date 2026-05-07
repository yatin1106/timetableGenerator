/*
 * timetable.cpp
 * -------------
 * Reads JSON input from stdin (sent by Node.js server),
 * runs graph coloring to generate a conflict-free timetable,
 * and prints the result as JSON to stdout.
 *
 * Input JSON format:
 * {
 *   "teachers":   [{"id":1, "name":"Dr. X"}, ...],
 *   "subjects":   [{"id":1, "name":"Math", "code":"MA101", "teacherId":1}, ...],
 *   "classrooms": [{"id":1, "roomNo":"A-101"}, ...]
 * }
 */

#include <iostream>
#include <vector>
#include <string>
#include <map>
#include <set>
#include <algorithm>

using namespace std;

struct Teacher   { int id; string name; };
struct Subject   { int id; string name; string code; int teacherId; };
struct Classroom { int id; string roomNo; };
struct TimetableEntry { string subject, code, teacher, room, day, time; int slot; };

struct Graph {
    int numNodes;
    vector<vector<int>> adj;
    vector<int> color;
    Graph(int n) : numNodes(n), adj(n), color(n, -1) {}
    void addConflict(int u, int v) { adj[u].push_back(v); adj[v].push_back(u); }
};

void greedyColor(Graph& g) {
    g.color[0] = 0;
    for (int i = 1; i < g.numNodes; i++) {
        set<int> used;
        for (int nb : g.adj[i]) if (g.color[nb] != -1) used.insert(g.color[nb]);
        int slot = 0;
        while (used.count(slot)) slot++;
        g.color[i] = slot;
    }
}

int pickRoom(int slot, map<int,set<int>>& usedRooms, const vector<Classroom>& rooms) {
    for (auto& r : rooms)
        if (!usedRooms[slot].count(r.id)) { usedRooms[slot].insert(r.id); return r.id; }
    return rooms[0].id;
}

string jsonStr(const string& json, const string& key) {
    string search = "\"" + key + "\":\"";
    size_t p = json.find(search);
    if (p == string::npos) return "";
    p += search.size();
    size_t e = json.find('"', p);
    return json.substr(p, e - p);
}

int jsonInt(const string& json, const string& key) {
    string search = "\"" + key + "\":";
    size_t p = json.find(search);
    if (p == string::npos) return -1;
    p += search.size();
    return stoi(json.substr(p));
}

vector<string> jsonArray(const string& json, const string& key) {
    vector<string> items;
    string search = "\"" + key + "\":[";
    size_t start = json.find(search);
    if (start == string::npos) return items;
    start += search.size();
    size_t end = json.find("]", start);
    string arr = json.substr(start, end - start);
    int depth = 0; string cur;
    for (char c : arr) {
        if (c == '{') { depth++; cur += c; }
        else if (c == '}') { depth--; cur += c; if (depth == 0) { items.push_back(cur); cur = ""; } }
        else if (depth > 0) cur += c;
    }
    return items;
}

string esc(const string& s) {
    string o; for (char c : s) { if (c == '"') o += "\\\""; else o += c; } return o;
}

int main() {
    string input, line;
    while (getline(cin, line)) input += line;

    vector<Teacher> teachers;
    for (auto& obj : jsonArray(input, "teachers"))
        teachers.push_back({ jsonInt(obj,"id"), jsonStr(obj,"name") });

    vector<Subject> subjects;
    for (auto& obj : jsonArray(input, "subjects"))
        subjects.push_back({ jsonInt(obj,"id"), jsonStr(obj,"name"), jsonStr(obj,"code"), jsonInt(obj,"teacherId") });

    vector<Classroom> rooms;
    for (auto& obj : jsonArray(input, "classrooms"))
        rooms.push_back({ jsonInt(obj,"id"), jsonStr(obj,"roomNo") });

    if (teachers.empty()) teachers.push_back({1,"Default Teacher"});
    if (rooms.empty())    rooms.push_back({1,"Room-1"});
    if (subjects.empty()) { cout << "[]\n"; return 0; }

    vector<string> days  = {"Monday","Tuesday","Wednesday","Thursday","Friday"};
    vector<string> times = {"08:00-09:00","09:00-10:00","10:00-11:00","11:00-12:00","12:00-13:00","14:00-15:00","15:00-16:00","16:00-17:00"};
    map<int,pair<string,string>> slotMap;
    int idx = 0;
    for (auto& d : days) for (auto& t : times) slotMap[idx++] = {d, t};

    int n = subjects.size();
    Graph g(n);
    for (int i = 0; i < n; i++)
        for (int j = i+1; j < n; j++)
            if (subjects[i].teacherId == subjects[j].teacherId)
                g.addConflict(i, j);

    greedyColor(g);

    map<int,set<int>> usedRooms;
    vector<TimetableEntry> result;
    for (int i = 0; i < n; i++) {
        int slot = max(0, g.color[i]) % (int)slotMap.size();
        int roomId = pickRoom(slot, usedRooms, rooms);
        string tName = "Unknown", rName = "?";
        for (auto& t : teachers) if (t.id == subjects[i].teacherId) { tName = t.name; break; }
        for (auto& r : rooms)    if (r.id == roomId)                 { rName = r.roomNo; break; }
        result.push_back({ subjects[i].name, subjects[i].code, tName, rName, slotMap[slot].first, slotMap[slot].second, slot });
    }

    sort(result.begin(), result.end(), [](auto& a, auto& b){ return a.slot < b.slot; });

    cout << "[\n";
    for (int i = 0; i < (int)result.size(); i++) {
        auto& e = result[i];
        cout << "  {\n"
             << "    \"slot\":"      << (e.slot+1)       << ",\n"
             << "    \"day\":\""     << esc(e.day)       << "\",\n"
             << "    \"time\":\""    << esc(e.time)      << "\",\n"
             << "    \"subject\":\"" << esc(e.subject)   << "\",\n"
             << "    \"code\":\""    << esc(e.code)      << "\",\n"
             << "    \"teacher\":\"" << esc(e.teacher)   << "\",\n"
             << "    \"room\":\""    << esc(e.room)      << "\"\n"
             << "  }" << (i+1 < (int)result.size() ? "," : "") << "\n";
    }
    cout << "]\n";
    return 0;
}