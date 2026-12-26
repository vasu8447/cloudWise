#include <iostream>
using namespace std;
class demo
{
    int x=10
    public:
    static void display()
    {
        cout<<x<<endl;
    }
};
int main()
{
    demo::display();
    return0;
}