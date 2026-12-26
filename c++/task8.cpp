#include <iostream>
using namespace std;
class demo
{
    int x;
    public:
    demo()
    {
        x=50;
    }
    static void display(demo obj)
    {
        cout<<obj.x<<endl;
    }
};
int main()
{
    demo d;
    demo::display(d);
    return0;
}
